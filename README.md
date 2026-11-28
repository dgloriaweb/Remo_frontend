# Remo_frontend

 App to collect and manage feedback, suggestions and bugs all in one place

phpmyadmin url: http://localhost:8084/phpmyadmin/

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
[x] Basic member interface to add new items through `POST /api/entries`.
[x] Create the feedback database tables and connect the current data to the backend.
[x] Add the API endpoints currently used by the frontend: category, status, user-group and entry lists, entry creation, and entry discussions.
[x] Replace JSON imports in frontend views with backend API calls.
[ ] Remove the submitter group and status fields from the new feedback form. Derive the group automatically from the member's status, with the exact rule still to be decided. Set new feedback status to "Ellenőrzés alatt" by default.
[ ] Restrict `/add_entry` through access management to members only, not all users. Remove the "A beküldéshez jelentkezz be" prompt once this access control is in place.
[ ] Add `user_group_id` to `member` so each application membership can have its own user group.
[ ] Remove `email` from the `member` table.
[ ] Add a basic `/users` page to mock assigning membership. Restrict access to users in group 1 or 2.
[ ] Should have projects, not just one. 
[ ] member interface to check status and maybe add follow-up message to items
[ ] Add Developers some sort of admin interface where they see the top rated tasks and mark them as kanba board (in progress, not started, waiting, done, released) but that shouldn't be the same as the ticket status, this is internal
[ ] Add remaining API endpoints for feedback interactions, such as voting and creating discussions.
[ ] Add user_group to user



Add hozza a ticketekhez: 
- az elofizetesnel nem lehet havi ismetlodot beallitani
- a fizetesnel a visszajelzesesek nincsenek visszairanyitva, nincs UI
- a hibanal szinten nincs ui
- az ugyfeladatoknal sem lehet beallitani a megujulo elofizetest


