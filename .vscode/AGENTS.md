# Repository working rules

These rules apply to all work in this repository.

## Repository and filesystem boundaries

- Treat the open repository as the only accessible project context. Read or inspect files only inside this repository. Do not access files, directories, or resources outside it without the user's explicit consent.
- Do not create, edit, move, or delete content outside this repository.
- Keep all code and documentation changes inside the repository and within the scope of the current task.

## Commands and environment

- Do not run terminal commands unless the user has explicitly consented to running commands. This includes read-only commands as well as commands that change files.
- Before running commands, explain what they will do and get consent for that scope. Consent to inspect does not authorize commands that modify files, install software, or change the environment.
- Do not install or remove libraries, change dependencies, or otherwise alter the current environment without explicit consent.
- Do not run `apt`, `apt-get`, or system update commands without explicit consent.
- Do not run the project, its code, or live tests. Do not test against live services or production systems.

## Change discipline

- Make the smallest change that completes the requested task. Do not expand the task or make unrelated cleanups.
- Follow DRY and SOLID where they fit the codebase and task; avoid unnecessary abstractions or restructuring.
- Treat an existing user edit that replaces or removes a suggested change as a refusal of that suggestion. Do not restore or reapply it unless the user asks.
- If you notice a bug or fault outside the current task, report it to the user without changing it.

## CSS changes

- Before adding a CSS rule, check whether removing or simplifying an existing style can achieve the result. Avoid stacking duplicate or overriding rules, which can cause styles to be ignored or overwritten.

## External access

- Do not access the network, external services, or user accounts without the user's explicit consent.
- Do not send messages, publish content, or make changes in external systems unless the user explicitly authorizes that specific action.
