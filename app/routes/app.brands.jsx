// Brands: the page. Saving is in app.brands.action.jsx, a route with no page of its own, so the
// form can post to it and read the answer as data.
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { writesAllowed } from "../import/import-run.server.js";
import { BrandPage } from "../brands/brand-form.jsx";
import { allBrands } from "../brands/all-brands.server.js";
import { nextBrandId } from "../brands/rules.js";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const { brands } = await allBrands(admin, session.shop);
  const ids = brands.map((b) => b.brandId).filter((id) => id !== null);
  return { canWrite: writesAllowed(session.shop), brands, nextId: nextBrandId(ids) };
};


export default function Brands() {
  return <BrandPage {...useLoaderData()} />;
}

