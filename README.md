# Remo_frontend

App to collect and manage feedback, suggestions and bugs all in one place

When running the frontend on localhost, the backend temporarily maps the local origin to the existing Zenélek Pulzus application. This mapping is hardcoded in the backend controller at `app/Http/Controllers/Api/ApplicationContextController.php` and should be changed there.

phpmyadmin url: http://localhost/phpmyadmin/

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

## TODO

- [x] Basic member interface to add new items through `POST /api/entries`.
- [x] Create the feedback database tables and connect the current data to the backend.
- [x] Add the API endpoints currently used by the frontend: category, status, user-group and entry lists, entry creation, and entry discussions.
- [x] Replace JSON imports in frontend views with backend API calls.
- [x] Review Laravel authentication and Fortify docs for email verification, password reset, and OTP options before implementation.
- [x] member connect to user_group
- [x] member connect to user
- [x] member connect to application.
- [x] Remove the submitter-group field from the new feedback form and request payload.
- [x] Restrict `/add_entry` creation to users who are members of the current application.
- [x] Remove the now-redundant "A beküldéshez jelentkezz be" prompt from the new feedback form.
- [x] Add `user_group_id` to `member` so each application membership can have its own user group.
- [x] Remove `email` from the `member` table.
- [x] Should have applicatons, not just one.
- [x] Add user_group to user
- [x] Add translation file saving endpoint on backend, set button on frontend to use it
- [x] Save application id as session state based on backend application data for this frontend url
- [ ] assign members to app_id
- [ ] create link table between users and applications, so that I can be a user/member for all applications (don't want a list of app_ids in the users table)
- [ ] Add member_events table, log creating, modifying, status before, status after, etc
- [ ] Add a basic `/users` page to mock assigning membership. Restrict access to users in group 1 or 2.
- [ ] member interface to check status and maybe add follow-up message to entries
- [ ] Add Developers some sort of admin interface where they see the top rated tasks and mark them as kanba board (in progress, not started, waiting, done, released) but that shouldn't be the same as the ticket status, this is internal
- [ ] Add remaining API endpoints for feedback interactions, such as voting and creating discussions.
- [ ] Add server-side bot protection for feedback submissions and limit each member to 3 feature requests per day.
- [ ] Remove the status field from the new feedback form and request payload. Have the backend derive the group from the member's application membership and default new feedback to "Ellenőrzés alatt".
- [ ] Add account email verification codes, password reset, and related account recovery flows; use MailHog for local email testing and choose a production email provider.
- [ ] assign entries to applications (think)
- [ ] create application_events table
- [ ] assign category entries to app_id
- [ ] assign discussions to app_id
- [ ] assign statuses to apps
- [ ] assign votes to apps
- [ ] assign translations to apps (??)
- [ ] add favicons to applications somehow (think)

#### Upload translation file validations

[ ] Generate filenames server-side.
[ ] Restrict file size.
[ ] Validate using json_decode().
[ ] Render translations as text, never using v-html.
[ ] Restrict directory permissions

Add hozza a ticketekhez:

- a fizetesnel a visszajelzesesek nincsenek visszairanyitva, nincs UI
- a hibanal szinten nincs ui
- az ugyfeladatoknal sem lehet beallitani a megujulo elofizetest

