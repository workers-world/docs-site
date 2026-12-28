import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DOC_EXTENSIONS = ['.mdx', '.md'];
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const JSX_LINK_ELEMENTS = ['a', 'LinkButton'];

/** @param {string} file */
function isFile(file) {
	try {
		return statSync(file).isFile();
	} catch {
		return false;
	}
}

/**
 * @param {string} root
 * @param {string} file
 */
function isInside(root, file) {
	const rel = path.relative(root, file);
	return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/**
 * Mirrors the github-slugger output Astro uses for content entry ids.
 * @param {string} segment
 */
function slugSegment(segment) {
	return segment
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
		.replace(/ /g, '-');
}

/**
 * @param {string} docsRoot
 * @param {string} file
 */
function routeFor(docsRoot, file) {
	const rel = path.relative(docsRoot, file);
	const slug = rel
		.slice(0, -path.extname(rel).length)
		.split(path.sep)
		.map(slugSegment)
		.join('/')
		.replace(/\/index$/, '');
	return slug === 'index' ? '/' : `/${slug}/`;
}

/** @param {string} target */
function findDoc(target) {
	if (DOC_EXTENSIONS.includes(path.extname(target))) {
		return isFile(target) ? target : undefined;
	}
	const candidates = [
		...DOC_EXTENSIONS.map((ext) => `${target}${ext}`),
		...DOC_EXTENSIONS.map((ext) => path.join(target, `index${ext}`)),
	];
	return candidates.find(isFile);
}

/**
 * Resolve a link written relative to the source document (e.g. `./other`,
 * `../section/page.mdx#anchor`) to its site route. Returns `undefined` when
 * the link is not relative or does not point at an existing docs page.
 *
 * @param {string} href
 * @param {string} sourceFile
 * @param {string} docsRoot
 * @returns {string | undefined}
 */
export function resolveRelativeDocLink(href, sourceFile, docsRoot) {
	if (!href || href.startsWith('/') || href.startsWith('#') || href.startsWith('?')) {
		return undefined;
	}
	if (SCHEME.test(href) || !isInside(docsRoot, sourceFile)) return undefined;

	const suffixAt = href.search(/[?#]/);
	const rawPath = suffixAt < 0 ? href : href.slice(0, suffixAt);
	const suffix = suffixAt < 0 ? '' : href.slice(suffixAt);

	let decoded;
	try {
		decoded = decodeURIComponent(rawPath);
	} catch {
		return undefined;
	}

	const target = path.resolve(path.dirname(sourceFile), decoded);
	if (!isInside(docsRoot, target)) return undefined;

	const doc = findDoc(target);
	return doc ? `${routeFor(docsRoot, doc)}${suffix}` : undefined;
}

/**
 * Sätteri hast plugin that rewrites source-relative docs links to site routes.
 * Pages render at `<page>/index.html`, so a browser would otherwise resolve
 * `./sibling` one directory too deep.
 *
 * @param {{ docsRoot: URL }} options
 * @returns {import('satteri').HastPluginDefinition}
 */
export function relativeDocLinks({ docsRoot }) {
	const root = fileURLToPath(docsRoot);

	/**
	 * @param {unknown} href
	 * @param {import('satteri').HastVisitorContext} ctx
	 */
	const resolve = (href, ctx) =>
		typeof href === 'string' && ctx.fileURL?.protocol === 'file:'
			? resolveRelativeDocLink(href, fileURLToPath(ctx.fileURL), root)
			: undefined;

	/** @type {import('satteri').HastFilteredVisitor<import('satteri').MdxJsxFlowElementHast | import('satteri').MdxJsxTextElementHast>} */
	const jsx = {
		filter: JSX_LINK_ELEMENTS,
		visit(node, ctx) {
			for (const attr of node.attributes) {
				if (attr.type !== 'mdxJsxAttribute' || attr.name !== 'href') continue;
				const route = resolve(attr.value, ctx);
				if (route) ctx.setProperty(node, 'href', route);
			}
		},
	};

	return {
		name: 'docs-site:relative-doc-links',
		element: {
			filter: ['a'],
			visit(node, ctx) {
				const route = resolve(node.properties?.href, ctx);
				if (route) ctx.setProperty(node, 'href', route);
			},
		},
		mdxJsxFlowElement: jsx,
		mdxJsxTextElement: jsx,
	};
}
