export interface HtmlPolicyFixture {
  name: string;
  input: string;
  includes: string[];
  excludes: string[];
}

export const HTML_POLICY_FIXTURES: readonly HtmlPolicyFixture[] = [
  {
    name: 'valid layout and SVG',
    input: '<section style="display:grid;gap:16px"><svg data-emporion-icon="shield"><path d="M2 2"></path></svg></section>',
    includes: ['<section', 'display:grid', 'gap:16px', '<svg', 'data-emporion-icon="shield"'],
    excludes: [],
  },
  {
    name: 'scripts and event handlers',
    input: '<div onclick="alert(1)">ok<script>alert(1)</script><img src="/ok.jpg" onerror="alert(2)"></div>',
    includes: ['<div>ok', 'src="/ok.jpg"'],
    excludes: ['onclick', 'onerror', '<script', 'alert(1)'],
  },
  {
    name: 'unsafe URI and style',
    input: '<a href="javascript:alert(1)" style="color:red;background:url(javascript:x);position:fixed">bad</a>',
    includes: ['<a style="color:red">bad</a>'],
    excludes: ['javascript:', 'background:', 'position:'],
  },
  {
    name: 'forms are removed',
    input: '<form action="/steal"><input name="token"><p>hidden</p></form><p>safe</p>',
    includes: ['<p>safe</p>'],
    excludes: ['<form', '<input', 'hidden'],
  },
] as const;
