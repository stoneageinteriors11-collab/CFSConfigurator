// Buttons in the order status app's look: small caps on navy, green, red or grey. Takes the same
// settings as s-button.
import { colourOf } from "./button-colour.js";

export const BUTTON_CSS = `
.cfs-btn { display: inline-block; font-family: inherit; font-weight: 700; font-size: 11px; line-height: 1; text-transform: uppercase; letter-spacing: .02em; color: #fff; border: 1px solid transparent; border-radius: 4px; padding: 10px 14px; cursor: pointer; align-self: flex-start; justify-self: start; width: fit-content; max-width: 100%; }
.cfs-btn:disabled { opacity: .45; cursor: not-allowed; }
.cfs-btn.cfs-busy { cursor: progress; }
.cfs-btn.cfs-busy::after { content: ""; display: inline-block; width: 9px; height: 9px; margin-left: 8px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; vertical-align: -1px; animation: cfs-spin .7s linear infinite; }
input[type=file]::file-selector-button { font-family: inherit; font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: .02em; color: #fff; background: #2f4560; border: 1px solid #2a3e56; border-radius: 4px; padding: 10px 14px; margin-right: 10px; cursor: pointer; }
@keyframes cfs-spin { to { transform: rotate(360deg); } }
.cfs-navy { background: #2f4560; border-color: #2a3e56; }
.cfs-red { background: #b9444f; border-color: #9e3943; }
.cfs-green { background: #2e7d46; border-color: #276a3b; }
.cfs-grey { background: #e4e7eb; border-color: #c9ced6; color: #2f3b4a; }
`;

export default function Button({ colour, variant, tone, loading, disabled, onClick, type = "button", href, target, children }) {
  const className = `cfs-btn cfs-${colourOf({ colour, variant, tone })}${loading ? " cfs-busy" : ""}`;
  // A navigation button: the link keeps Shopify's in-app routing; the span carries the look.
  if (href)
    return (
      <s-link href={href} target={target}>
        <span className={className}>{children}</span>
      </s-link>
    );
  return (
    <button
      type={type}
      className={className}
      disabled={Boolean(disabled) || Boolean(loading)}
      aria-busy={loading ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
