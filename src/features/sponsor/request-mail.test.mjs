import assert from "node:assert/strict";
import test from "node:test";
import { requestMail } from "./request-mail.ts";

test("what a visitor types cannot add markup to the mail", () => {
  const { html, text } = requestMail({ name: '<img src="x">', href: "https://acme.example/?a=1&b='2'" }, '"><b>@acme.example');
  assert.doesNotMatch(html, /<img|<b>|'2'/);
  assert.match(html, /&#60;img src=&#34;x&#34;&#62;/);
  assert.match(text, /Brand: <img src="x">/);
});
