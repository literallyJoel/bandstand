import assert from "node:assert/strict"
import { test } from "node:test"
import { renderToStaticMarkup as render } from "react-dom/server"
import { Button } from "@/components/ui/button"
import { Combobox, ComboboxInput } from "@/components/ui/combobox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

test("Button merges state-dependent classes with its defaults", () => {
  const html = render(
    <Button disabled className={({ disabled }) => (disabled ? "h-10" : "h-8")}>
      Save
    </Button>
  )
  assert.match(html, /\bh-10\b/)
  assert.doesNotMatch(html, /\bh-7\b/)
  assert.match(html, /\bbg-primary\b/)
})

test("ToggleGroup passes orientation to Base UI and preserves spacing alongside caller styles", () => {
  const html = render(
    <ToggleGroup
      orientation="vertical"
      spacing={0}
      style={{ color: "red" }}
      className={({ orientation }) => `layout-${orientation}`}
      defaultValue={["a"]}
    >
      <ToggleGroupItem value="a">First</ToggleGroupItem>
    </ToggleGroup>
  )
  assert.match(html, /layout-vertical/)
  assert.match(html, /--gap:0/)
  assert.match(html, /color:red/)
  assert.match(html, /aria-pressed="true"/)
})

test("ComboboxInput renders a labelled trigger and disables both controls", () => {
  const html = render(
    <Combobox>
      <ComboboxInput aria-label="Branch" disabled />
    </Combobox>
  )
  assert.match(html, /<input [^>]*disabled=""/)
  assert.match(html, /<button [^>]*aria-label="Toggle options"/)
  assert.match(html, /<button [^>]*disabled=""/)
})

test("Button lets callers replace the default hard shadow", () => {
  const html = render(<Button className="shadow-none">Flat</Button>)
  assert.match(html, /(?: |")shadow-none(?: |")/)
  assert.doesNotMatch(html, /shadow-\[/)
})
