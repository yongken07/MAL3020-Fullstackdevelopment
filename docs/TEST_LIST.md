# Automated Test List

## Automated test results

The backend test suite was run without Docker on 29 November 2026.

| Command | Jest summary | Outcome |
| --- | --- | --- |
| `cd backend; npm test` | Test Suites: **4 passed, 4 total**; Tests: **38 passed, 38 total** | Passed |

CampusChat currently has **38 passing automated backend tests**: unit tests for authentication and role middleware, API integration tests using Supertest and an in-memory MongoDB database, and worker-thread report calculation tests.

`Main report` identifies the six recommended examples. Every other test is marked `Appendix`.

## Full automated test inventory

| No. | Test file | Test name (exactly as written in the code) | What it checks | Type | Result |
| ---: | --- | --- | --- | --- | --- |
| 1 | `backend/tests/auth.middleware.test.js` | `rejects a request without an authorization header` | Authentication middleware returns 401 when no credentials are supplied. | unit | Pass — Appendix |
| 2 | `backend/tests/auth.middleware.test.js` | `rejects a request with a non-Bearer authorization header` | Authentication middleware rejects an unsupported authorization scheme. | unit | Pass — Appendix |
| 3 | `backend/tests/auth.middleware.test.js` | `attaches an active user for a valid token` | A valid JWT and active user allow the request to continue and attach the user. | unit | Pass — Main report |
| 4 | `backend/tests/auth.middleware.test.js` | `rejects an invalid token` | Authentication middleware rejects an invalid JWT. | unit | Pass — Appendix |
| 5 | `backend/tests/auth.middleware.test.js` | `rejects a deactivated user` | Authentication middleware blocks a deactivated account even with a valid token. | unit | Pass — Appendix |
| 6 | `backend/tests/auth.middleware.test.js` | `rejects a missing user` | Role middleware returns 403 when the request has no user. | unit | Pass — Appendix |
| 7 | `backend/tests/auth.middleware.test.js` | `rejects a user with a different role` | Role middleware blocks a user without the required role. | unit | Pass — Appendix |
| 8 | `backend/tests/auth.middleware.test.js` | `allows a user with an accepted role` | Role middleware permits a moderator when moderator is an accepted role. | unit | Pass — Appendix |
| 9 | `backend/tests/health.test.js` | `returns an ok status` | The API health endpoint responds with HTTP 200 and `{ status: "ok" }`. | API integration | Pass — Main report |
| 10 | `backend/tests/api.test.js` | `registration always creates a student` | Public registration cannot use its request body to create an administrator. | API integration | Pass — Main report |
| 11 | `backend/tests/api.test.js` | `duplicate student id rejected` | Registration rejects an already-used student ID. | API integration | Pass — Appendix |
| 12 | `backend/tests/api.test.js` | `wrong password rejected` | Login rejects an incorrect password. | API integration | Pass — Appendix |
| 13 | `backend/tests/api.test.js` | `protected route needs a valid token` | A protected rooms route rejects absent and invalid tokens. | API integration | Pass — Appendix |
| 14 | `backend/tests/api.test.js` | `read and update own profile` | A student can read and edit their own profile but cannot change their role. | API integration | Pass — Appendix |
| 15 | `backend/tests/api.test.js` | `students cannot list users or change roles` | A student cannot list users or alter another user's role. | API integration | Pass — Appendix |
| 16 | `backend/tests/api.test.js` | `admin can list users` | An admin can list users without password fields being returned. | API integration | Pass — Appendix |
| 17 | `backend/tests/api.test.js` | `deactivated user cannot log in or use old token` | Deactivated accounts cannot reuse an old token or log in again. | API integration | Pass — Appendix |
| 18 | `backend/tests/api.test.js` | `only admin can create rooms` | Only an admin can create a room; students are denied. | API integration | Pass — Appendix |
| 19 | `backend/tests/api.test.js` | `duplicate room name rejected` | Room creation rejects duplicate names. | API integration | Pass — Appendix |
| 20 | `backend/tests/api.test.js` | `students can browse rooms` | A student can retrieve a room created by an admin. | API integration | Pass — Appendix |
| 21 | `backend/tests/api.test.js` | `admin updates description` | An admin can change a room description. | API integration | Pass — Appendix |
| 22 | `backend/tests/api.test.js` | `invalid id returns 400, not a crash` | An invalid room ID returns a controlled 400 response. | API integration | Pass — Appendix |
| 23 | `backend/tests/api.test.js` | `student posts, reads and edits own message` | A student can create, read, and edit their own message. | API integration | Pass — Main report |
| 24 | `backend/tests/api.test.js` | `replies are saved and returned with the original quote` | Replies retain and return the original message and sender details. | API integration | Pass — Appendix |
| 25 | `backend/tests/api.test.js` | `reply to a message in another room is refused` | A reply cannot reference a message from a different room. | API integration | Pass — Appendix |
| 26 | `backend/tests/api.test.js` | `reply to a non-existent message is refused` | A reply to a missing message returns a not-found response. | API integration | Pass — Appendix |
| 27 | `backend/tests/api.test.js` | `a reply remains available after its original is deleted` | A reply remains visible with its stored preview after its original message is deleted. | API integration | Pass — Appendix |
| 28 | `backend/tests/api.test.js` | `empty message rejected` | Blank message content is rejected. | API integration | Pass — Appendix |
| 29 | `backend/tests/api.test.js` | `cannot edit or delete someone else's message as a plain student` | Students cannot edit or delete another student's message. | API integration | Pass — Appendix |
| 30 | `backend/tests/api.test.js` | `admin appoints moderator; student cannot` | Only an admin can appoint a moderator, and the role is updated. | API integration | Pass — Appendix |
| 31 | `backend/tests/api.test.js` | `moderator deletes message and it is logged` | A moderator can delete a message and the action is recorded in moderation logs. | API integration | Pass — Main report |
| 32 | `backend/tests/api.test.js` | `moderator mutes a student; muted student cannot post` | A moderator can mute a student, preventing that student from posting while other students can post. | API integration | Pass — Appendix |
| 33 | `backend/tests/api.test.js` | `sending works again after a mute expires` | A muted student can post again once the mute expiry time has passed. | API integration | Pass — Appendix |
| 34 | `backend/tests/api.test.js` | `students cannot mute; moderators cannot mute admins or moderate other rooms` | Permission rules prevent invalid mute actions by students and moderators. | API integration | Pass — Appendix |
| 35 | `backend/tests/api.test.js` | `only admin reads logs` | Moderation logs are restricted to administrators and contain expected actions. | API integration | Pass — Appendix |
| 36 | `backend/tests/api.test.js` | `deleting a room removes its messages` | Deleting a room removes its messages and makes the room unavailable. | API integration | Pass — Appendix |

| 37 | `backend/tests/api.test.js` | `admin can view a moderation report calculated in a worker` | Only an administrator can retrieve the moderation report, which contains worker-calculated statistics for moderators, rooms, and days. | API integration | Pass — Appendix |
| 38 | `backend/tests/moderationReport.worker.test.js` | `groups moderation actions by moderator, room, and day` | The report calculation groups moderation-log input into accurate totals for each moderator, room, and calendar day. | unit | Pass — Main report |
## Six recommended tests for the main report

1. **`attaches an active user for a valid token`** — This is a focused unit test of the authentication middleware, showing that valid JWT handling and user lookup are both required before access is granted. It demonstrates isolated testing with mocked dependencies.
2. **`returns an ok status`** — This small API integration test is useful evidence that the deployed API can be checked by clients or CI without database setup. It is also easy to explain alongside the health endpoint.
3. **`registration always creates a student`** — This covers an important security rule: clients cannot submit a role value to self-register as an administrator. It demonstrates that authorization is enforced on the server, not trusted from the frontend.
4. **`student posts, reads and edits own message`** — This is a strong end-to-end API scenario for CampusChat's core feature because it covers creating, retrieving, and updating chat content in one test.
5. **`moderator deletes message and it is logged`** — This shows moderation and persistence working together: a moderator action succeeds and an audit record is available to an admin.
6. **`groups moderation actions by moderator, room, and day`** — This directly demonstrates the parallel-processing requirement: the data aggregation logic used by the Node.js worker thread produces separate, accurate moderator, room, and day statistics without occupying the main chat server loop.

## Frontend verification

The frontend is verified by a successful production build in the CI pipeline, which confirms that the React application compiles successfully. The user-interface workflows below are also manually tested in the browser.

## Manual test cases

| No. | Test | Steps | Expected result | Result |
| ---: | --- | --- | --- | --- |
| 1 | Register | Open the student login page, choose registration, enter a new name, student ID, and password, then submit. | A student account is created and the user is signed in. | |
| 2 | Login | Open the student login page, enter valid student credentials, and submit. | The student is signed in and shown the room browser. | |
| 3 | Wrong password | Enter a registered student ID with an incorrect password and submit. | Login is rejected with an error message. | |
| 4 | Join a room | Sign in as a student and open an available interest room. | The room details and its messages are displayed. | |
| 5 | Send and edit a message | In a room, send a message, then use its edit control and save revised text. | The message appears in the room and shows the revised content as edited. | |
| 6 | Reply to a message | Select reply on an existing message, enter reply text, and send it. | The reply is displayed with a quote or preview of the original message. | |
| 7 | Moderator deletes a message | Sign in as a room moderator and delete another student's message. | The message is removed and the moderation action is recorded. | |
| 8 | Admin creates a room | Sign in as an administrator, enter a room name and optional description, then create it. | The new room appears in the administrator room list and is available to students. | |
