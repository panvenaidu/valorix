# Valorix game catalog implementation plan

Add a public game catalog to the existing Next.js App Router application. A player should be able to open it from the home or product preview page, choose a collection, search it and share a link to an individual record. Use Valorant-API for game content and keep the existing player, match and performance examples labeled as previews.

## Scope and evidence

On 8 December 2026 the provider listed 21 endpoint families, advertised 18 game languages and documented keyless JSON requests. Live checks also found collections for content editions, missions and objectives. The following paths are relative to `https://valorant-api.com/v1/`. During planning, every listed collection returned an array, and requesting the first record's UUID at the collection path returned the matching record. Version returned one object. Treat counts, UUIDs, dates and the current build as upstream data that can change. [Provider overview](https://valorant-api.com/) · [Endpoint dashboard](https://dash.valorant-api.com/)

| Area | Verified paths |
| --- | --- |
| Gameplay | `agents`, `maps`, `gamemodes`, `gamemodes/equippables`, `gear`, `ceremonies` |
| Weapons | `weapons`, `weapons/skins`, `weapons/skinchromas`, `weapons/skinlevels` |
| Cosmetics and store content | `buddies`, `buddies/levels`, `bundles`, `contenteditions`, `contenttiers`, `currencies`, `flex`, `levelborders`, `playercards`, `playertitles`, `sprays`, `sprays/levels`, `themes` |
| Competition and progression | `competitivetiers`, `contracts`, `events`, `missions`, `objectives`, `seasons`, `seasons/competitive` |
| Game build | `version` |

## Tasks and handoffs

### 1. Inventory the provider and define the registry

**GPT-6 Luna · High reasoning.** This task can start immediately.

- Compare the homepage and dashboard with live responses. For each supported path record its user-facing label, stable route slug, upstream path and shape. Record supported query parameters and locale values. Keep nested collection paths intact when constructing UUID requests.
- Identify record identifiers, human-readable names, optional artwork and common relationships. Competitive tier sets, content editions, competitive seasons, objectives and level borders need fallbacks for missing conventional display names.
- Publish the registry and helper contracts to the client, pages, detail and verification owners as soon as the types are stable. Add further confirmed provider resources or operations to the coverage inventory.

**Completion criteria**

Each collection and the version singleton has a unique entry and a reachable catalog destination. Registry entries can be traced to a provider reference or a successful live response. A registry test or equivalent comparison catches an accidentally omitted endpoint.

### 2. Implement the typed data client

**GPT-6 Luna · High reasoning.** Start with the registry contract from task 1.

- Build shared server-side list and detail reads from registry paths. Validate the upstream HTTP status and JSON envelope, distinguish a missing record from an unavailable service, and handle both collection and singleton data.
- Support the provider's applicable options, including localization and the playable-agent filter. Ensure localized strings and the objects returned by `language=all` can both reach the UI. Bound cache lifetime and plan for large responses from weapon and cosmetic endpoints.
- Give the page layer a consistent record, display name and identifier and retain the provider fields needed for deeper inspection. Keep build and test runs independent of live API availability.

**Completion criteria**

Tests or executable checks demonstrate collection, nested UUID and singleton reads. Verify query propagation, locale-aware fields and empty data. Exercise an invalid ID, upstream error and malformed response. Changing category or locale returns the corresponding data.

### 3. Build the browse pages and connect site navigation

**GPT-6 Luna · High reasoning.** Use the registry and data-client interfaces from tasks 1–2. The page layout can proceed against representative records.

- Implement `/catalog`, `/catalog/[category]` and `/catalog/[category]/[id]`. Surface every registry entry, including nested resources. Include source attribution and a route back to the category or catalog.
- Provide labeled category search, locale and applicable filter controls. Paginate large lists before sending records to the browser. Preserve valid search and locale state in links, reset pagination when filters change and handle invalid categories, IDs and page values.
- Add discoverable links from the home page and product preview. Follow the existing visual language, provide usable keyboard focus and size the layouts for narrow screens. Show distinct results for an empty search and a failed request.

**Completion criteria**

Starting from either existing page, a user can reach a collection, find a record, open its detail page and return. Deep links work on reload. A large collection pages without duplicate or skipped results for a stable upstream response. Empty results and service failures have legible next actions.

### 4. Render complete record details and media

**GPT-6 Luna · High reasoning.** Use representative responses from task 1 and the detail page interface from task 3. Build renderers in parallel with the page shell.

- Present gameplay data in recognizable groups. Examples include agent roles and abilities, map callouts and coordinates, weapon damage ranges and shop data, and competitive tiers with their names and icons. Expose nested cosmetic variants, season links and progression data where the response supplies them.
- Render localized text, timestamps, lists and media using their actual value shapes. Keep zero and false values legible. Handle empty arrays, missing art, nullable weapon/shop statistics and records without a display name. Make remaining provider fields inspectable so less common records retain their detail.

**Completion criteria**

Inspect one richly nested record, one sparse record and one localized record. Verify the version page exposes its build metadata. Check that nested content, artwork and available video can be inspected on mobile without forcing every asset to load up front.

### 5. Verify endpoint coverage and user flows

**GPT-6 Luna · High reasoning.** Start alongside inventory. Production and UI checks depend on tasks 2–4.

- Compare registry entries with the independent path inventory above. For each collection, sample an actual UUID and check the returned identity. Check the version object's build fields separately. Record unavailable endpoints and upstream failures with the affected path.
- Exercise home and preview navigation, index, search, filters, pagination, localized and all-language views, nested detail and version. Cover unknown category, invalid record, empty results, unavailable upstream, missing artwork and unusually large responses. Use deterministic fixtures for failure cases that are difficult to reproduce live.
- Run the repository lint command, TypeScript checks and the production build. Smoke-test representative routes on the production app. Verify desktop, narrow-screen and keyboard interactions where the environment permits.

**Completion criteria**

The handoff lists what passed, what failed and which checks could not run. Every confirmed endpoint has a coverage result. Build or runtime defects found during verification go back to the responsible owner for correction and retest.

### 6. Add live agent artwork to the Vision preview

**GPT-6 Luna · Medium reasoning.** Depends on task 2's `listValorantCatalog` client contract.

- Fetch a small playable-agent metadata set on the server for the existing Vision preview agent tiles. Pass only each preview agent's image URL and role through the component tree; preserve all local sample match and performance figures.
- Keep the route build independent of the upstream API. On request-time API failure or missing/broken artwork, render the existing initials and local role labels.
- Make clear that the preview's statistics remain sample data even when its agent portraits and roles come from the catalog.

**Acceptance:** the Vision preview shows catalog portraits and roles when available, retains initials and local roles when the service or an image fails, and builds without requiring a live API response. Verify that sample stats remain visibly described as placeholder data.
