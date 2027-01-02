# Remo_frontend

App to collect and manage feedback, suggestions and bugs all in one place

When running the frontend on localhost, the backend temporarily maps the local origin to the existing Zenélek Pulzus application. This mapping is hardcoded in the backend controller at **app/Http/Controllers/Api/ApplicationContextController.php** and should be changed there.

phpmyadmin url: http://localhost/phpmyadmin/

## Frontend endpoints

Use `.env` for local development. For live builds, `npm run build` loads `.env.production` over any shared settings in `.env`. Both files are ignored by Git. On a hosted build service, supply the production settings as build environment variables. Restart Vite or rebuild after changes. Keep secrets out of **VITE\_\*** variables. Paths containing **{id}** use the selected record's ID.

The password reset form uses Laravel's same-origin web routes. Vite proxies them during development. In production, route those paths to Laravel before the SPA fallback. Laravel's **FRONTEND_URL** and reset link path must match the deployed frontend.

## Applications

| id  | name                   | url                                |
| --- | ---------------------- | ---------------------------------- |
| 1   | Feature Zenelek Pulzus | https://zenelekpulzus.netlify.app/ |
| 2   | Self                   | tbc                                |

## Users

- Superuser (full access, eg. devs)
- Admins (Manage content)
- Members (subscribers, people with account)
- Guests (no edit/vote just read)

## Visibility

- Admins can access the information needed for their administrative responsibilities.
- Management can view compliments.
- Users can view their own requests and their current statuses.

## New deployment pre-flight test

- Backend .env DB_DATABASE name changed
- Frontend .env VITE_API_BASE_URL name changed
- Backend **.env** setting **FRONTEND_APP_REDIRECT** points to the correct application for local testing.
- Backend CORS configuration allows the frontend origin. CORS_ALLOWED_ORIGINS url is added
- The backend configuration cache has been cleared after **.env** changes.
- All migrations have run on the new database.
- The new database has been seeded.
- The home website url has been added as new application. Keep the first for debug
- Frontend **application-context** identifies the correct application.
- The database contains all required data, and all Fetch/XHR requests succeed.
- The welcome page loads with all required data.
- The initial admin (**user_id = 1**) is set up before new users register.
- User can register

## TODO

- [x] Basic member interface to add new items through **POST /api/entries**.
- [x] Create the feedback database tables and connect the current data to the backend.
- [x] Add the API endpoints currently used by the frontend: category, status, user-group and entry lists, entry creation, and entry discussions.
- [x] Replace JSON imports in frontend views with backend API calls.
- [x] Review Laravel authentication and Fortify docs for email verification, password reset, and OTP options before implementation.
- [x] member connect to user_group
- [x] member connect to user
- [x] member connect to application.
- [x] Remove the submitter-group field from the new feedback form and request payload.
- [x] Restrict **/add_entry** creation to users who are members of the current application.
- [x] Remove the now-redundant "A beküldéshez jelentkezz be" prompt from the new feedback form.
- [x] Add **user_group_id** to **member** so each application membership can have its own user group.
- [x] Remove **email** from the **member** table.
- [x] Should have applicatons, not just one.
- [x] Add user_group to user
- [x] Add translation file saving endpoint on backend, set button on frontend to use it
- [x] Save application id as session state based on backend application data for this frontend url
- [x] Remove member.name
- [x] New entry should be saved with the current application_id (now it's mixed up due to last changes in db)
- [x] assign members to app_id
- [x] create link table between users and applications, so that I can be a user/member for all applications (don't want a list of app_ids in the users table)
- [x] assign entries to applications (think)
- [x] assign category entries to app_id
- [x] Centralise the chosen pastel palette, button hover colours and flash message colours in CSS variables.
- [x] create seeders for repetitive things like status
- [x] create seeders for one default category that can be edited
- [x] assign statuses to apps
- [x] Test migrations,fix
- [x] Fix the application-context call to use the correct application_id even on localhost, make it simply editable for admins
- [ ] Admin → Manage users — Implement the Disable action and connect it to an admin-only API endpoint. Keep account status independent of login lockouts.
- [ ] Admin->User events log list all app user events, registration, login, etc.
- [ ] Hide login link if user is logged in
- [ ] Check discussion and vote dependencies against the live database. - check how this works
- [ ] Ensure application-specific filtering and membership validation.
- [ ] Review frontend integration, author names and vote counts.
- [ ] Separate the test data by application, create test data on app id =1
- [ ] Add member_events table, log creating, modifying, status before, status after, etc
- [ ] Add a basic **/users** page to mock assigning membership. Restrict access to users in group 1 or 2.
- [ ] member interface to check status and maybe add follow-up message to entries
- [ ] Add Developers some sort of admin interface where they see the top rated tasks and mark them as kanba board (in progress, not started, waiting, done, released) but that shouldn't be the same as the ticket status, this is internal
- [ ] Add remaining API endpoints for feedback interactions, such as voting and creating discussions.
- [ ] Add server-side bot protection for feedback submissions and limit each member to 3 feature requests per day.
- [ ] Remove the status field from the new feedback form and request payload. Have the backend derive the group from the member's application membership and default new feedback to "Ellenőrzés alatt".
- [ ] Add account email verification codes, password reset, and related account recovery flows; use MailHog for local email testing and choose a production email provider.
- [ ] create application_events table
- [ ] assign discussions to app_id
- [ ] add favicons to applications somehow (think)
- [ ] Fix the menu on responsive
- [ ] if I want to register as users (laravel level) and the app finds my email, we need to handle that without the user noticing anything, eg. we send a soft email that the app knows you from ABC website, if you are happy to use the same login on DEF website, please click here, else use a different email address (click here to register with a different email) now this is irrelevant here, just need something like this
- [ ] Maybe add a separate website where the user can revoke their memberships on all sites, I think it's a GDPR requirement anyway.
- [ ] Might send regular emails every 6 months to delete one of these memberships?
- [ ] Test database migration
- [ ] Title should be the title of the application
- [ ] Always offer an optional contact form after clicking assistance, regardless of the backend assessment. Otherwise, different responses could reveal whether an email address exists in your database.

#### User management

- [ ] Add admin privileges and setup access control
- [ ] Monitor any user changes
- [ ] Add username to register
- [ ] Add change username option in user menu
- [ ] Show/hide menu items using access control
- [ ] Account sharing for existing users - Test thoroughly!!!
- [ ] Require the same unlock assistance form and confirmation for every email to avoid revealing account existence. Include a 50-character minimum, **company_website** honeypot, rate limiting and activity checks.
- [ ] Test: create new user
- [ ] Write the code to edit username
- [ ] Edit on live UPDATE **users** SET **name** = 'Márk Nagy' WHERE **users**.**id** = 3;
- [ ] Reset password lock to 5 after testing with 2

#### Upload translation file validations

[ ] Generate filenames server-side.
[ ] Restrict file size.
[ ] Validate using json_decode().
[x] Render translations as text, never using v-html.
[ ] Restrict directory permissions

Add hozza a ticketekhez:

- a fizetesnel a visszajelzesesek nincsenek visszairanyitva, nincs UI
- a hibanal szinten nincs ui
- az ugyfeladatoknal sem lehet beallitani a megujulo elofizetest

Folyatats holnap a lock out assistance endpoint backend elkeszitesevel

### Dashboard

- [ ] HELP page count

### Dynamic entry fields
- [ ] Replace hardcoded teacher fields with app-scoped extra-field definitions.
- [ ] Associate extra fields with categories and show them when that category is selected.
- [ ] Define each field’s key, label, type, optional/required status, and order; store submitted values and preserve existing teacher data.
- [ ] Store each response in `entry_extra_field_value` by `entry_id` and `extra_field_id`; validate it belongs to the entry’s category and app.