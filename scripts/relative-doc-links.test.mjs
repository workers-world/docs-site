import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { relativeDocLinks, resolveRelativeDocLink } from '../src/lib/relative-doc-links.mjs';

const root = mkdtempSync(path.join(tmpdir(), 'docs-links-'));
for (const file of [
	'index.mdx',
	'1_architecture/index.mdx',
	'1_architecture/agent-control.mdx',
	'1_architecture/ci-cd-three-lines.mdx',
	'96_operations/quality-ops.md',
	'1_architecture/img/diagram.png',
]) {
	mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
	writeFileSync(path.join(root, file), '');
}
after(() => rmSync(root, { recursive: true, force: true }));

const source = path.join(root, '1_architecture/agent-control.mdx');
const resolve = (/** @type {string} */ href) => resolveRelativeDocLink(href, source, root);

test('resolves source-relative links to site routes', () => {
	assert.equal(resolve('./ci-cd-three-lines'), '/1_architecture/ci-cd-three-lines/');
	assert.equal(resolve('ci-cd-three-lines/'), '/1_architecture/ci-cd-three-lines/');
	assert.equal(resolve('./ci-cd-three-lines.mdx'), '/1_architecture/ci-cd-three-lines/');
	assert.equal(resolve('../96_operations/quality-ops'), '/96_operations/quality-ops/');
	assert.equal(
		resolve('./ci-cd-three-lines?x=1#top'),
		'/1_architecture/ci-cd-three-lines/?x=1#top',
	);
});

test('maps index documents to their directory route', () => {
	assert.equal(resolve('./index.mdx'), '/1_architecture/');
	assert.equal(resolve('.'), '/1_architecture/');
	assert.equal(resolve('../index'), '/');
	assert.equal(resolve('..'), '/');
});

test('leaves other links untouched', () => {
	for (const href of [
		'',
		'/1_architecture/ci-cd-three-lines/',
		'#section',
		'?tab=1',
		'https://example.com/ci-cd-three-lines',
		'//example.com/x',
		'mailto:team@example.com',
		'./missing-page',
		'./img/diagram.png',
		'../../outside',
		'./%E0%A4%A',
	]) {
		assert.equal(resolve(href), undefined, href);
	}
	assert.equal(resolveRelativeDocLink('./x', path.join(root, '..', 'README.md'), root), undefined);
});

test('plugin rewrites anchors and MDX link components', () => {
	const plugin = relativeDocLinks({ docsRoot: pathToFileURL(`${root}/`) });
	/** @type {string[]} */
	const updates = [];
	const ctx = /** @type {any} */ ({
		fileURL: pathToFileURL(source),
		setProperty: (
			/** @type {unknown} */ _node,
			/** @type {string} */ key,
			/** @type {string} */ value,
		) => updates.push(`${key}=${value}`),
	});

	/** @type {any} */ (plugin.element).visit({ properties: { href: './ci-cd-three-lines' } }, ctx);
	/** @type {any} */ (plugin.mdxJsxFlowElement).visit(
		{ attributes: [{ type: 'mdxJsxAttribute', name: 'href', value: './index' }] },
		ctx,
	);
	/** @type {any} */ (plugin.mdxJsxTextElement).visit(
		{ attributes: [{ type: 'mdxJsxAttribute', name: 'href', value: { type: 'expr' } }] },
		ctx,
	);

	assert.deepEqual(updates, ['href=/1_architecture/ci-cd-three-lines/', 'href=/1_architecture/']);
});
