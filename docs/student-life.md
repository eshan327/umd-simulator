# Following a student through the Mall

**Try a Wednesday class change.** Set the date to October 14, 2026 and the time to 1:49 p.m. Go to Tydings Hall, descend to G and take the cross hall to the sloped auditorium, room 0130. Watch a student in the middle of a row when the lecture ends at 1:50. Students leave in waves. Follow one through the aisle and up the stairs to the main entrance.

**Try a shared elevator ride.** On a weekday afternoon, walk into McKeldin Library and approach the elevator on the right. Press **E** to call it. Step inside once the doors open and press **E** again to select a floor. If someone boards with you, face them and press **F** to say hello. Try greeting them again after stepping out.

## Where the numbers come from

The simulation assigns 432 fictional students stable identities, close friends, home areas, clothing, walking speeds and daily routines. Each registration belongs to a person independently of the order in which the renderer sees them. There are no personal records or live enrollment requests.

[Testudo lists nine sections of GVPT170](https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170) sharing the Monday and Wednesday 1–1:50 p.m. lecture. These sections offer 225 places in total. The simulator models 502 chairs in the auditorium. It selects 19–22 students per section each day for this meeting, including some late arrivals. The October 14 example has 183 fictional attendees. Actual turnout is unknown.

The same students have Friday discussions. A person can miss one meeting and attend the next. This table gives the Friday start times and assigned rooms from the public schedule. The numbered rooms in the discussion schedule can share representative classroom space in the simulation.

| Section | Friday  | Tydings room |
| ------- | ------- | ------------ |
| 0101    | 9 a.m.  | 0101         |
| 0102    | 10 a.m. | 0111         |
| 0103    | 1 p.m.  | 1101         |
| 0104    | 9 a.m.  | 0102         |
| 0105    | 10 a.m. | 1101         |
| 0106    | 1 p.m.  | 1102         |
| 0107    | 10 a.m. | 1102         |
| 0108    | 1 p.m.  | 1118         |
| 0109    | 2 p.m.  | 1118         |

[Other sampled classes](../src/studentCourses.ts) use smaller groups. Study, lunch, personal errands, off-campus trips and student employees are illustrative. Lecture content, room arrangements, travel times and elevator loads are approximations. Off-map stops use routes that extend beyond the walking boundary.

## Movement and memory

The [daily schedule](../src/studentLife.ts) reserves seats and staggers departures. [Room routes](../src/studentMotion.ts) connect the door, stairs or lift to a seat. In Tydings, students share the route to a row entrance before taking their individual paths to their seats.

The close and distant models use the same two [credited base figures](../public/assets/people/CREDITS.txt). [Crowd animation](../src/studentCrowd.ts) blends adjacent joint poses every frame, including the motion of hats and backpacks. Everyone keeps an individual tempo for idle and seated movements. The same character can walk through a doorway without restarting a stride. Nearby figures add individual gestures and small props. The number of people in a room no longer determines when the entire group changes detail.

The stairs and the player's elevator use separate travel paths. The player can share the cabin with up to three students. Background trips use estimated waiting and travel times. The simulation does not dispatch every elevator in every building in real time. At peak traffic, people can overlap or take the same turn closely together.

Pausing to talk can delay someone. Skipping ahead preserves that delay until the student has had time to catch up. Rewinding or opening a shared view restores scheduled movement. Recognition lasts until reload, including across time changes. Conversation history and individual delays stay out of shared links. The clock preview leaves the active trip untouched until **Set time**.

## Checking the simulation

Run the following from the repository root after installing the locked dependencies.

| Command                                  | Evidence                                                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `node --test tests/studentLife.test.mjs` | Identity, attendance, delays, calendar, cabin capacity and time jumps                                                  |
| `node --test tests/pedestrians.mjs`      | Survey routes, room clearance, seat occupancy and stair movement in the constructed buildings                          |
| `node --test tests/studentRendering.mjs` | Close and distant motion in successive Chrome frames, occupancy across quality levels and shader errors |

With the production preview running on port 4181, use `node tests/continuity.mjs` for a keyboard walkthrough, `node tests/social.mjs` for recognition and time travel, and `node tests/district.mjs` for all buildings and the camera links. Set `URL` to test another local server. The continuity walk uses a fixed animation clock for repeatable distances. Frame rate must be measured in a separate real-time run.
