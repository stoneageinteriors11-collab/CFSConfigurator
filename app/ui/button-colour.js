/** The colour of a button, from the same settings s-button takes. colour overrides them. */
export function colourOf({ colour, variant, tone }) {
  if (colour) return colour;
  if (tone === "critical") return "red";
  if (variant === "primary") return "green";
  if (variant === "secondary") return "grey";
  return "navy";
}
