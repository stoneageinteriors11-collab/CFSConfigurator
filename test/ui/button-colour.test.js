import assert from "node:assert/strict";
import { test } from "node:test";
import { colourOf } from "../../app/ui/button-colour.js";

test("colours say what a button does", () => {
  assert.equal(colourOf({}), "navy");
  assert.equal(colourOf({ variant: "primary" }), "green");
  assert.equal(colourOf({ variant: "secondary" }), "grey");
  assert.equal(colourOf({ tone: "critical" }), "red");
});

test("a named colour wins, so a selected tab can be navy", () => {
  assert.equal(colourOf({ variant: "primary", colour: "navy" }), "navy");
});
