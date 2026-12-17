# CLAUDE.md — CLB Charity Web App

Engineering guide for this repository. Read this before writing code. It defines
the tech stack (with pinned versions), coding conventions, folder structure and the
working rules. See [README.md](README.md) for how to run the app.

Each rule lives in **one** place. Section 8 holds only process rules; stack and style
rules are in sections 2-6 — do not copy them back into section 8.

---

## 1. What this project is

A charity web app for a Vietnamese student club (CLB): public pages for donation
campaigns and news, plus an internal dashboard for members. **No payments are
processed** — donations happen externally via VietQR / `thiennguyen.app`; admins
update progress manually (or import a bank statement, see the donation feature).

- Roles: `ADMIN`, `CONTRIBUTOR`, `MEMBER`, anonymous donor.
- Architecture: **modular monolith** (not microservices). Features are isolated
  so any one can later be extracted into a microservice.

---

## 2. Tech stack (pinned versions)

### Backend
| Thing | Version | Notes |
|---|---|---|
| Java | **26** | `<release>26</release>`; use modern language features (below) |
| Spring Boot | **4.1.0** | brings Spring Framework 7.0.x, Jakarta EE 11 |
| Spring Framework | 7.0.x | managed by Boot |
| Hibernate ORM | 7.x | managed by Boot |
| Jackson | **3.x** | package is `tools.jackson.*` (NOT `com.fasterxml.jackson.*`) |
| Build | **Maven** | `backend/pom.xml`; no Gradle |
| Migrations | Flyway | via the `spring-boot-flyway` module (not bare `flyway-core`) |
| Auth | Spring Security + JWT | JJWT 0.12.6, access 15m / refresh 7d |
| Storage | Cloudinary | `cloudinary-http5` 2.4.0 (free 25GB) |
| PDF | iText 7 | 7.2.5 |
| Mapping | **MapStruct** | 1.6.3 (+ `lombok-mapstruct-binding` 0.2.0) |
| Boilerplate | **Lombok** | 1.18.46 (JDK 26 support) |
| API docs | springdoc-openapi | 3.0.0, Swagger UI at `/swagger-ui.html` |

### Frontend
| Thing | Version | Notes |
|---|---|---|
| React / react-dom | **19.3.x** | functional components only |
| Routing | react-router **8.x** | single `react-router` package; never `react-router-dom` |
| TypeScript | **5.9.x** | strict mode; TS 7.0 (native compiler) is GA but pin 5.9 until tooling catches up |
| Build | Vite | latest |
| Styling | TailwindCSS **4.x** + Shadcn/ui | `@tailwindcss/vite`, `@import "tailwindcss"` in `index.css` (no PostCSS) |
| Data | TanStack Query v5 | |
| Forms | React Hook Form + Zod | |
| Auth state | Zustand | access token in memory only |
| Editor | Tiptap | |
| HTTP | Axios | JWT-refresh interceptors |

> Dependencies: default to the **latest stable** release and check it
> (`npm view <pkg> version`, Maven Central) instead of guessing or keeping an old
> version "to be safe". The pins above are the only deliberate exceptions. When the
> user asks to upgrade, do it — if unsure it works, try it and let the build tell.

---

## 3. Backend folder structure (modular monolith)

Package base `com.clb.charity`. **Package-by-feature**; each feature is
self-contained and references other features **by id only** (no cross-feature
JPA relations, no cross-feature entity imports).

```
com.clb.charity/
├── common/                       # shared kernel (no feature logic)
│   ├── config/                   # @ConfigurationProperties, beans (OpenAPI, Cloudinary, RestClient)
│   ├── security/                 # SecurityConfig, JWT provider/filter, AuthPrincipal
│   ├── exception/                # ApiException hierarchy + GlobalExceptionHandler (ProblemDetail)
│   └── util/                     # pure helpers (e.g. SlugUtil)
├── <feature>/                    # campaign, post, member, auth, report, storage, vietqr
│   ├── domain/                   # JPA entities + enums
│   ├── dto/
│   │   ├── request/              # *Request records (inbound, validated)
│   │   └── response/             # *Response records (outbound)
│   ├── repository/               # Spring Data JPA interfaces
│   ├── mapper/                   # MapStruct @Mapper interfaces
│   ├── service/                  # service INTERFACE
│   │   └── impl/                 # *ServiceImpl (@Service)
│   └── controller/               # @RestController
└── CharityApplication.java
```

**Rules**
- A feature package must not import another feature's `domain`, `repository`, or
  `service/impl`. Cross-feature needs go through the other feature's `service`
  interface, passing/returning ids or DTOs. When feature A must veto or contribute
  to something owned by feature B (e.g. blocking a campaign delete), B declares a
  small SPI interface in its `service` package and A implements it as a `@Component`
  (see `CampaignDeletionGuard`).
- `common` never depends on a feature (exception: `Role` and `AuthProvider` live
  in `member/domain`; `Role` is imported by `common/security` plus any feature
  doing an RBAC check (campaign, comment, inquiry, auth), and `AuthProvider` by
  `auth` and `common/security/oauth2` — accepted since both are thin,
  JPA-persisted classification enums with no relations/behavior).
- Discriminator/vocabulary enums that multiple features must reference by design
  (e.g. `CommentTargetType`, `ReactionTargetType`, `NotificationType`,
  `NotificationReferenceType`, `Granularity`) live in `common/model/`, not in the
  "owning" feature's `domain`.

**Enforcement**: there is no lint/boundary tool wired up (backend or frontend,
deliberately — not worth the setup cost at this size). These sections **are** the
enforcement: new code must follow them; existing violations are migrated
opportunistically, one feature at a time, never in a big-bang pass.

---

## 4. Backend coding conventions

### 4.1 Java 26 language use
- **DTOs are `record`s** — immutable request/response objects. Do not use Lombok
  on DTOs.
- Prefer `switch` expressions, pattern matching, text blocks, `var` for obvious
  local types (never for fields or public API).
- No `null` returns from services for "not found" — throw the domain exception.
- Constants over magic numbers/strings (`private static final`).

### 4.2 Lombok (use it, but scoped)
- **Entities**: `@Getter @Setter @NoArgsConstructor` (add `@AllArgsConstructor`/
  `@Builder` only if needed). Keep all JPA annotations and field initializers.
- **DI**: `@RequiredArgsConstructor` on `@Service`/`@RestController`/config beans
  with `private final` dependencies — no hand-written constructors.
- **Logging**: `@Slf4j` then `log.info(...)` — no hand-declared loggers.
- **Do NOT** use `@Data` on entities (breaks equals/hashCode with JPA) and do NOT
  use Lombok on records.

### 4.3 MapStruct (all entity↔DTO mapping)
- `@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)`.
- Mappers are Spring beans, injected into service impls. No hand-written mapping.
- Use `@Mapping(target = "...", ignore = true)` for fields the service sets
  itself (slug, createdBy, status, timestamps), and `@MappingTarget` for updates.

### 4.4 Service layer
- Public **interface** in `service/`, `@Service` implementation in `service/impl/`.
- `@Transactional(readOnly = true)` at class level; `@Transactional` on write
  methods. Business rules and validation live here, not in controllers.
- Changes to a campaign's money fields (donations, progress, totals) load the row
  with the pessimistic lock (`findByIdForUpdate`); any method that saves the whole
  campaign entity (edit, status change) does too, so it cannot overwrite a
  concurrent change with stale values.

### 4.5 Controllers
- Thin. `@RestController` under `/api/v1/...`. Validate inbound with `@Valid`.
- Return the DTO **directly** — never wrap in a custom success envelope.
  `201` for creates, `204` for deletes.
- Paginated endpoints: service returns `Page<T>`, controller wraps it as
  `new PagedModel<>(page)` before returning (never return `Page<T>` directly —
  its raw JSON leaks internals). JSON: `{content, page: {size, number,
  totalElements, totalPages}}`.
- Every handler carries an `@Operation(summary = "...")` for OpenAPI.

### 4.6 Errors — RFC 9457 ProblemDetail only
- Throw a subclass of `common/exception/ApiException` (carries status/title/type).
- `GlobalExceptionHandler` converts everything to `ProblemDetail`. Never build a
  custom error envelope, and never construct `ProblemDetail` inside a
  service/controller.
- **Exception**: `common/security`'s `AuthenticationEntryPoint`/`AccessDeniedHandler`
  build `ProblemDetail` directly — a rejection there never reaches
  `GlobalExceptionHandler`, so there's no other way to emit RFC 9457 for it.
- Only a unique-key violation (SQLState `23505`) maps to `409`; other integrity
  violations stay `500` so real bugs stay visible.

### 4.7 Persistence & migrations
- Flyway files in `src/main/resources/db/migration/`. The initial schema is
  `V1__init_schema.sql`; seed is `V2__seed_data.sql`. **Never edit an applied
  migration** — add a new `V{n}__*.sql`.
- **Exception**: a migration that has never been applied anywhere except the
  developer's local DB (not deployed) may be amended or merged, but only with the
  user's explicit approval. Then repair the local DB before restarting the
  backend: drop what the old version created and delete its row in
  `flyway_schema_history`; abort if it already holds real data.
- `spring.jpa.hibernate.ddl-auto=validate` — the schema is owned by Flyway.

### 4.8 Security
- Stateless JWT. Access token 15 min (memory on the client); refresh token 7 days
  in an HttpOnly cookie, rotated on refresh, revocable server-side.
- Authorization is centralized in `SecurityConfig` request matchers; roles map to
  `ROLE_<NAME>` authorities.

### 4.9 Comments (STRICT — applies to ALL code: Java AND frontend TS/TSX)
> The rules below are written in Javadoc terms but bind frontend code identically
> (JSDoc `/** */`, `@param`, `@return`, `//`). Every function/method in `.ts`/`.tsx` —
> including component functions, inner handlers, methods inside `useImperativeHandle`
> and Tiptap `Node.create` — follows them. A function with params never gets a
> one-line JSDoc. Write them when writing the function, not afterwards.
- **Every method** gets a **single one-sentence Javadoc stating WHAT it does**
  (no why), then **one blank Javadoc line**, then `@param` for each parameter
  (and `@return` when not obvious):
  ```java
  /**
   * Changes a campaign's status, enforcing the allowed lifecycle transitions.
   *
   * @param id campaign id
   * @param target the desired status
   * @return the updated campaign
   */
  ```
- The WHAT line stays on **one line** — do not wrap it while it still fits within
  the **120-column** line width (only wrap if it would exceed 120 columns).
- Always keep the blank line separating the WHAT sentence from the `@param`/
  `@return`/`@throws` block.
- Explain **why** only for genuinely non-obvious or long logic, as a `//` comment
  **inside** the method body — **exactly one line, never wrapped across two or
  more `//` lines**, no exceptions.
- **Non-method one-liners** (class, record, interface, field, constant, enum value,
  CSS rule — Java, TS/TSX, CSS) use a single-line `//` comment (`/* */` in CSS), never
  `/** ... */`, even on one line. Javadoc/JSDoc blocks are for methods/functions only.
- Do not document Lombok-generated accessors. Do not restate the obvious.
- Before reporting any phase done, audit the new/changed files for wrapped WHAT
  lines, one-liner JSDoc on functions with params, undocumented functions, and
  multi-line `//` comments, and for any line over 120 columns.

### 4.10 Tests
- JUnit 5 + Mockito. Mock repositories and collaborators; use the **real**
  MapStruct mapper (`Mappers.getMapper(XMapper.class)`) so mapping is exercised.
- Unit tests must not require a running DB/Cloudinary.
- Stub collaborators with the **specific** argument (`eq(account)`), not `any()`,
  wherever the argument is the thing under test, and capture saved entities with
  `ArgumentCaptor` to assert what was persisted.
- Test methods (`@Test`, `setUp`, test helpers) are **exempt** from the §4.9 Javadoc rule — don't add or ask about it.

---

## 5. Frontend coding conventions

- **Strict TypeScript**, no `any`. `interface` for object shapes, `type` for
  unions. Response types must mirror backend JSON exactly (camelCase).
- **Functional components only.** Data via TanStack Query hooks; forms via React
  Hook Form + Zod; auth state via Zustand (access token in memory, never
  localStorage — the refresh cookie is HttpOnly).
- Axios instance with `baseURL: '/api/v1'`, `withCredentials: true`, and a
  single-flight 401→`/auth/refresh`→retry interceptor.
- Errors surface `ProblemDetail.detail` (toast). No magic numbers (extract
  constants).
- **i18n is mandatory app-wide, including internal/admin pages.** All
  user-facing text — labels, toasts, placeholders, empty states, and form
  validation messages — must go through `react-i18next`'s `t()`, backed by
  `src/i18n/locales/{vi,en}.json`. Vietnamese is the default/fallback locale;
  never hardcode a string directly in JSX or in a validation message. Enum-keyed
  label maps (status, category, role, ...) are functions that call `t()`, not
  static `Record<Enum, string>` objects. Zod schemas that need translated
  messages are built by a factory function (`buildXxxSchema(t)`) invoked inside
  the component via `useMemo(() => buildXxxSchema(t), [t])`, since schemas
  declared at module scope can't call `t()`. Plural keys need `_one`/`_other` in
  `en.json` (vi uses no suffix). This does not apply to user-generated bilingual
  *content* (e.g. a campaign's title/titleEn) — that uses the existing
  `localized(i18n.language, vi, en)` helper.

### 5.0a Frontend architecture: feature-sliced (target — migrating incrementally)

The backend organizes by feature (§3); the frontend follows the same principle —
group by *domain*, not by technical layer — so new code lands in the right place by
construction instead of drifting into flat shared folders.

```
frontend/src/
├── features/
│   └── <name>/                 # campaign, member, auth, post, donation, event, faq,
│       ├── api.ts              # partner, reaction, comment, registration, inquiry,
│       ├── types.ts            # notification, dashboard, settings
│       ├── components/         # feature-specific components (dialogs, cards, sections)
│       ├── pages/              # route-level pages owned by this feature (public + admin)
│       └── hooks.ts            # only if the feature needs its own hooks
├── shared/
│   ├── ui/                     # shadcn primitives (still at components/ui during the migration)
│   ├── components/             # generic, multi-feature components (logo, mode-toggle,
│   │                            # language-toggle, notification-bell, error-boundary...)
│   ├── layouts/                # base-layout, public-layout + their single-consumer parts
│   │                            # (site-header, site-footer, app-sidebar, nav-main, nav-user,
│   │                            # scroll-to-top-button, command-search, facebook-page-widget)
│   ├── hooks/ lib/ config/ store/ types/ (common.ts, theme*.ts only) i18n/
├── router/
└── App.tsx / main.tsx
```

**Boundary rule** (mirrors the backend's "cross-feature by id only"): a feature must
not reach into another feature's internals (`features/campaign/components/x` must not
import `features/post/api`). Cross-feature needs go through the other feature's
exported `api` functions, passing/returning ids.

**Migration policy (incremental, never a big-bang rewrite):**
- All **new** files follow this layout; never add a new flat file to the old
  `types/`, `api/`, or `components/` locations.
- **Existing** code migrates one domain at a time, opportunistically — when the
  domain is touched for another task, or in a dedicated small pass.
- Every batch is small (one domain or a handful of related files), followed
  immediately by `tsc --noEmit` + `npm run build` + a browser smoke check before the
  next batch. Bulk automated rewrites (regex over many files) are only done in small,
  individually verified batches — a single regex once silently deleted unrelated
  import lines in 8 files and was caught only because `tsc` ran right after.
- A half-migrated codebase is expected; do not rush a full migration to "fix" it.

### 5.1 UI verification (STRICT — no exceptions)
- **"It renders and the click works" is NOT "verified."** DOM checks
  (`getComputedStyle`, `getBoundingClientRect`, text content, `read_page`) only prove
  a component is present, not that it looks right. Any change that affects visual
  layout MUST be checked against a real rendered screenshot before it is reported done.
- **Use the in-app Browser first** (it can already be signed in, which needs no login
  at all). Only if its screenshots are unavailable (it has failed before: "the Browser
  pane is not displayed, so the page is not compositing frames") say so and fall back
  to **Playwright**: `npx --yes playwright@1.61.1` (Chromium is normally cached), a
  throwaway `.mjs` in the scratchpad that reuses the cached login session (§8 testing
  rule), navigates, interacts, calls `page.screenshot()`; then read the PNG.
- Wait **~500ms after a dialog/modal opens** before screenshotting — Radix's open
  animation makes a mid-transition shot look broken even when the final state is fine.
- Use realistic data shaped like the real use case (a square logo for a logo field,
  40 rows for a ledger), not a convenient placeholder.
- Critique the screenshot: do same-purpose elements (icon circles, field rows,
  buttons) share identical alignment/spacing/border treatment across the whole
  component, and does it look designed or like a rough first draft (bare whitespace,
  no hierarchy)? One row with `items-center` + border and three without is not "verified".
- In the same pass check the adjacent states: hover, dark mode, empty/one/many items,
  and the mirrored edge (top/bottom vs left/right, first vs last).
- **Scroll before you judge**: in any scrolling dialog/table, scroll to the bottom and
  confirm the header, title and footer behave — a first-screen screenshot hides this
  class of bug.
- **Polish upgrades, never strips**: when polishing or redesigning (including the
  `unslop-ui` skill), restyle the user's existing elements — icons, rank badges,
  gradients, colors, decorations — so they match the new look; never delete them, they
  were designed on purpose. Removing or replacing one, and any other subjective call
  (spacing density, layout balance, how much decoration), needs the user's yes first.

### 5.2 Admin table & dialog UI patterns
- **Never** use a generic "..." (`MoreHorizontal`) overflow menu for row actions.
  Every action gets its own icon button with a real, specific icon (`Pencil` =
  edit, `Trash2` = delete, `HandCoins` = donations, `Users` = registrants, ...). A
  dropdown triggered from an icon is fine when the icon itself represents picking
  one of several choices (e.g. `ArrowRightLeft` for "change status" opening a list
  of valid transitions) — never a bare "show me more actions" catch-all.
- Consolidate edits to different fields of the **same** record into one Edit
  dialog (e.g. role + active status + public display title in one "Edit member"
  dialog) rather than one icon per field. Only genuinely separate sub-resources (a
  donations ledger, a registrations roster) get their own dialog and row icon.
- **Scrolling dialogs**: never put `overflow-y-auto` on `DialogContent` — it scrolls the
  title and footer away and turns on horizontal scroll. Use
  `flex max-h-[90vh] flex-col overflow-hidden`; header and footer stay fixed and one
  region is the only scroller: for a form/content dialog wrap the fields in
  `<DialogBody>` (inside the `<form>` when the footer is the submit row, with the form
  `flex min-h-0 flex-1 flex-col`); for a ledger use `<Table containerClassName="min-h-0
  flex-1 overflow-y-auto rounded-md border">` with a `sticky top-0 bg-background`
  `TableHeader`. shadcn cells are `nowrap`, so text cells that can be long use
  `break-words whitespace-normal`.
- `DialogHeader`/`DialogFooter` draw the full-bleed dividers (`-mx-6`) and `DialogContent`
  places the close button; a custom header inside a `p-0` dialog must add `mx-0`
  (see `member-edit-dialog`). In a short confirm dialog (title + text + buttons) the
  header holds only the `DialogTitle`; the `DialogDescription` goes right after it.
- Within one dialog, every field row uses the **same** layout primitive (e.g.
  `flex items-center gap-3 rounded-lg border p-3` for an icon + label + control
  row) — pick one pattern per dialog and apply it to every row, no mixing
  (`items-start` vs `items-center`).

### 5.3 Icon-only controls & interactive-element hygiene (STRICT)
- **Every icon-only interactive control** — a `Button` showing only an icon, a
  `Switch`, a `Toggle`, or any control with no visible text label — MUST get both an
  `aria-label` and a shared `Tooltip` (`components/ui/tooltip.tsx` —
  `Tooltip`/`TooltipTrigger`/`TooltipContent`, never a plain `title=` attribute)
  using the same text. Add it the moment the control is created; don't rely on a
  later audit (it was missed twice: first `Button`s, then `Switch`/`SidebarTrigger`).
- **Radix `data-state` collision**: never make a component that uses its *own*
  `data-state` for styling (`Switch`, `Toggle`, `Tabs`, `Accordion`, ...) the
  **direct** child of `TooltipTrigger asChild` (or any Radix `asChild` trigger) — the
  trigger's `data-state` silently overwrites it and breaks its colors, invisibly to
  lint/typecheck/build. Wrap it in a plain `<span className="inline-flex">` and make
  **that span** the `asChild` target.
- **Every new clickable primitive** must include `cursor-pointer` in its base
  className (browsers don't give `<button>` a pointer cursor). Already missed once
  each in: `Tabs`, `Dialog`/`Sheet` close buttons, `Switch`, `Checkbox`, `Toggle`,
  `RadioGroup`, `Accordion`, `NavigationMenu`, `Sidebar` menu buttons/actions, and
  `DropdownMenu`/`Command`/`Select` items (which shipped with `cursor-default`).
  Check any new shadcn primitive against this list.

### 5.4 Mobile overflow & literal requests
- Mobile single-column grids need `grid-cols-1`, else the implicit `auto` column expands the viewport.
- Check overflow under mobile emulation via `innerWidth` vs the device width, not `scrollWidth`.
- Admin list toolbars (search, filters, add button) stack only below `sm:` (mobile): full-width
  add button, full-width search, filters in a 2-column grid, then the total. From `sm:` up keep
  the natural-width row layout; never stretch these controls on tablet.
- A `Card` that wraps a table is `overflow-hidden py-0` (Card's default `py-6` leaves a blank strip above the header).
- "Bỏ" / "remove" means delete, not move or restyle.
- VietQR uses the `qr_only` template; bank details are app-rendered rows.

---

## 6. Build & run

The whole stack runs in Docker (`docker-compose.yml`): `clb_postgres`, `clb_backend`
(:8080), `clb_frontend` (Vite dev server with HMR, :5173, proxying `/api` to the
backend service).

```bash
docker compose up -d          # everything
# without Docker: cd backend && mvn spring-boot:run ; cd frontend && npm install && npm run dev
```

Seeded admin: `admin@clb.vn` / `Admin@123`.

- **Frontend**: source is bind-mounted, so edits hot-reload (polling is enabled for
  Windows) — never rebuild for code changes. After adding an npm dependency run
  `docker exec clb_frontend npm install` and restart `clb_frontend` (the container
  has its own `node_modules`). Restart `clb_frontend` after any backend rebuild.
- **Backend rebuild**: `docker compose build backend; docker compose up -d backend`.
  Wait until `docker ps` shows the new container with an uptime in *seconds*, then
  check `GET /api/v1/campaigns` → 200 before testing (testing against the old
  container has already produced a false result once).
- **Backend tests**: there is no local Maven, so tests run in a throwaway
  `eclipse-temurin:26-jdk` container (mount `backend` and `~/.m2`, run a script file
  that does `mvn -B -q -Dtest='!CharityApplicationTests' test`). Run it in the
  background — it takes 5-10 minutes — and read `backend/target/surefire-reports`.
  `CharityApplicationTests` always fails there (Testcontainers needs the Docker
  socket); exclude it, don't re-diagnose it.
- **Admin login is rate-limited** (429): follow the testing rule in §8.
- Render (prod): free tier spins down after ~15 min idle. `JAVA_TOOL_OPTIONS` lives
  only on Render: `-Xmx300m -Djdk.tls.client.protocols=TLSv1.2` (Supabase TLS workaround).

> ⚠️ **MANDATORY: run all `docker build` / `docker run -v` commands via PowerShell,
> never Bash. No exceptions.** Use explicit absolute paths for volume mounts, never
> `${PWD}` (it silently points at the wrong directory if the session cwd drifted).
> Never chain multi-command strings through PowerShell → `docker run` → `bash -c "..."`
> — escaping breaks silently and the command can exit 0 having done nothing; write
> anything beyond a single command to a script file and run that file.

> ⚠️ **Container hygiene**: `--rm` removes only the container, not images or build
> cache. After any ad-hoc test/build run, remove one-off images (`alpine`,
> `testcontainers/ryuk`, ...) and run `docker builder prune -f`; **keep
> `eclipse-temurin:26-jdk`** (reused constantly). Diff `docker images` against
> `docker-compose.yml`'s `image:`/`build:` entries instead of eyeballing. After
> `docker build`, check the repo root for a stray `*;C` folder and delete it.

---

## 7. Definition of done

Before reporting any task done, run the items that apply and report any you skipped
(faithful-reporting rule, §8):

- Backend: unit tests pass (§6 command), §4.9 audit (comments and 120 columns),
  migration added (§4.7).
- Frontend: `tsc --noEmit`, `eslint`, `prettier --check` clean; `npm run build` for
  structural changes; every user-facing string in both locales (§5).
- UI: screenshot-verified per §5.1 (scroll, dark mode, adjacent states).
- Docs: README/CLAUDE.md updated when an endpoint, rule or behaviour changed.
- Cleanup: test data deleted, one-off images removed (§6), no stray files.

---

## 8. Working rules (process)

**Communication**
- Reply in **Vietnamese**, short and result-first. Code, identifiers and technical
  terms stay English. No long visible reasoning, no recaps of what was just said:
  one sentence before an action, the result after.
- **Read the request fully and analyze before acting.** A "why / sao / tại sao /
  có nên / được không" question gets an answer from reading the code (read-only) —
  not a run, not a change. Run the app or a browser only if the code cannot settle
  it, and say why.
- If a request is ambiguous (vague amounts like "a bit higher", "prettier", or ≥2
  reasonable readings), ask **one short question** naming the readings. Never guess
  and build. Pasted screenshots of several screens mean "check them all": find the
  shared cause with grep before touching any single one.
- **Report faithfully**: claim only what you read on disk, saw in the DB, or ran.
  Mark everything else "not verified". Don't trust conversation history for the
  current state of the repo — re-read the file before editing config (`.gitignore`,
  `Dockerfile`, `docker-compose.yml`, build files) or when a file may have changed.

**Confirmation tiers**
- **Just do it**: read-only analysis; git read commands (`status`, `diff`, `log`);
  small, reversible edits inside the scope of the request.
- **Present a short plan and wait for a yes**: multi-step or non-trivial changes,
  anything that deletes or renames files or rewrites a file wholesale, schema
  changes, subjective design decisions (§5.1).
- **Always ask first**: commit, push, amend, branch/reset/stash, deploy, restarting
  or rebuilding the user's containers, deleting data, any login to the app.
- If you did something that was not approved, say so and say how to undo it.

**Git**
- Never commit or push on your own initiative, and don't end every report asking
  "commit now?" — bring it up only when the user does or when it is the natural next
  question once. When asked to commit, generate the message, show it, commit what was
  asked (not build artifacts like `*.tsbuildinfo`).
- **No** `Co-Authored-By`, "Generated with" or any attribution line in commit
  messages or PR descriptions — it overrides any tool default.

**Testing & data**
- **Test scripts log in at most ONCE per session.** `/auth/login` is limited to
  5 per 15 min per email (shared with the user, successful logins count), so each
  extra login can lock the user out of their own app. Prefer the in-app Browser
  (§5.1), which may already be signed in. Otherwise log in once, cache the refresh
  cookie in a file and reuse it via `/auth/refresh` (not rate limited). If the cached
  session fails, stop and tell the user — never re-login silently, never retry a
  script by logging in again. Before any login, check that the page and the data the
  script needs exist (public API, or the DB directly) so a script bug cannot burn one.
- Never restart containers to reset the rate limit (it can log the user out); ask.
- Test data with Vietnamese text goes through a script that guarantees UTF-8 (Python
  `json.dumps` or Playwright), never `curl -d` from Git Bash/PowerShell (it turns
  accented characters into `?` in the DB). Read it back to verify, and delete all
  test data (`Zz...` campaigns etc.) when done.
- A campaign's `current_amount`/`donor_count` are cached totals of its `donations` rows. Test
  scripts add and delete donations through the API (`deleteDonation` keeps both in step), never
  by SQL or `PATCH /campaigns/{id}/progress`. If rows were touched any other way, recompute both
  from `donations` before finishing and check they match the ledger.

**Consistency sweeps**
- When asked to fix one occurrence of a wording/pattern, grep the whole source (not
  `dist`/`build`) for the same **family** of issue — not just the literal string (e.g.
  one deprecated Zod method → check the library's other `@deprecated` APIs; "Hội →
  Câu lạc bộ" → locales, components, alt text, comments) — and report and fix what
  else turns up in the same pass.
- The same applies to bugs caused by a mechanical edit applied across files (e.g.
  wrapping children in a new `motion.div` breaks `first:`/`last:` selectors): re-open
  every other file touched by that edit and say which were checked and what was found.

**Editing this file** (any add or change of a rule)
1. Re-read the **whole** file first, then decide where the rule belongs: extend or
   tighten an existing rule, merge with a near-duplicate, or add a new one only if
   nothing covers it. One rule lives in exactly one place; other sections link to it.
2. Never append a descriptive paragraph "to be safe". A new rule must not repeat,
   contradict or weaken another rule; if it changes one, edit that one instead.
3. Keep rules short: the rule, a one-line reason, no incident stories.
4. Before finishing, re-read the whole file again and check for conflicts,
   duplicates, stale facts (paths, commands, versions — verify them against the repo)
   and broken markdown (balanced code fences, blank lines before headings). Report
   what the sweep found.

**Memory**: never write to the assistant's auto-memory. Every rule, preference or
lesson from the user goes into this file, nowhere else.
