# TableForAll: Make the Meal Gap Visible Before Everyone Arrives

> Draft for AWS Builder Center. Review the first-person details, confirm the cost in the AWS bill, and replace the repository/video placeholders before publishing.

When a community group plans a meal, “we have enough food” can still leave someone without a meal they can eat. A headcount alone does not tell an organizer whether there are enough vegetarian servings, whether a partner can provide halal options, or whether the venue is step-free. Those details often live in separate messages and spreadsheets. TableForAll brings the request and the offers into one view so organizers can see what is covered and what still needs help.

The app is designed for community organizers and local food partners coordinating a shared meal. An organizer posts the event date, location, total servings, and a priority need. A partner can offer servings and say which needs their offer covers. TableForAll displays total serving coverage alongside need-by-need coverage. A green “covered” signal means that the quantity requested for that need has been matched by partner offers; it does not certify a kitchen, a menu, or the handling of an allergen.

I chose this problem because the coordination gap is concrete and easy to miss. A dinner can be fully supplied by total count and still be short on one kind of meal. The dashboard therefore makes the uncovered need visible instead of presenting one overall percentage as the whole story. Sample requests in the app are fictional examples; I have not claimed a measured reduction in food insecurity or presented them as real community partners.

The aha moment came while shaping the first version of the data model. Counting only total servings made the demo look complete even when a dietary need had no matching offer. I changed the request and offer model so each request can name a need and quantity, and each partner offer can identify the quantity it covers. That makes the interface able to distinguish “forty servings offered” from “the eight halal servings are still missing.” It also gave the app a stronger demo: the user can see exactly how a new offer changes the gap.

The app uses AWS Amplify Gen 3 for hosting, email-and-password sign-in, a managed PostgreSQL backend, and the data API. The `meal_requests` and `partner_offers` tables are created by a versioned SQL migration. The migration enables row-level security, makes public meal details readable, and limits request edits to the organizer and offer edits to the partner who created them. The React front end uses the Amplify Gen 3 client SDK. In a local browser without backend configuration, it falls back to illustrative data saved in that browser, so sample changes are not mistaken for shared community records.

One useful resource during the build was AWS’s [guide to deploying with AI coding agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html). My tip for other builders is to keep the data-access rules beside the schema migration from the beginning. A table can look correct in a local UI and still expose data or reject writes when it is deployed. In Amplify Gen 3, a migration should explicitly include its grants, row-level security, and policies; then keep applied migrations immutable and add a new migration for later changes.

I learned that the right progress measure can change the product itself. A single completion bar is easy to scan, but the need-by-need view tells an organizer what action to take next. I also learned to separate example content from real shared records so a polished demo does not imply that a partnership or community outcome exists when it does not. One thing I would do differently is interview organizers and food providers before deciding which needs and offer fields matter most. This prototype is a starting point; a real pilot should test the workflow with local partners and revise the categories around their language.

TableForAll is configured for the AWS Amplify Basic plan with a one-BCU maximum backend capacity. AWS currently lists Basic at $0 per month within its published allowances; the app’s backend usage was 0.0 BCU-hours at the initial deployment check. That is a point-in-time figure, not a guarantee about a future bill. The app has no separate AI, maps, or email-sending integration, and the final running-cost claim should be checked against the account’s usage and bill before publication. When Basic-plan allowances are reached, resources pause; other AWS services used by an account can have separate charges.

**Category:** Social good — `#social-good`

**Project links (finish before publishing):**

- Live app: https://preview-xjsa--tableforall.amplify.app
- Public source repository: `[add GitHub URL after connecting GitHub]`
- Demo video: `[add public video URL after recording]`

