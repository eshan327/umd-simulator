# Student schedules

## Watching a class change

Choose Wednesday, October 14, 2026. At 12:55 pm the GVPT170 group approaches Tydings Hall and moves through the lobby toward the stairs and elevator. Go to G and follow the west wing to Lecture hall. The lecture runs from 1 to 1:50 pm. Allow a few minutes after the bell for the group to stand up, file out, climb back up or ride the elevator and cross the entrance.

On Thursday, October 15, the same hall hosts successive ECON200 groups. Watch students leave after 10:45 am or 12:15 pm, then advance the clock ten minutes to catch the next group arriving. On Friday, try following a GVPT170 student to a smaller discussion instead.

## Fall 2026 sources

The links in the first column open the University of Maryland’s public Testudo Schedule of Classes for term 202608. Times are local to College Park. Each row lists selected in-person meetings used by the simulation.

| Course                                                         | Section          | Days          | Time        | Building and room | Meeting        |
| -------------------------------------------------------------- | ---------------- | ------------- | ----------- | ----------------- | -------------- |
| [GVPT170](https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170) | 0101–0109 | Mon, Wed      | 13:00–13:50 | TYD 0130          | Shared lecture |
| [GVPT170](https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170) | 0101             | Fri           | 09:00–09:50 | TYD 0101          | Discussion     |
| [GVPT170](https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170) | 0102             | Fri           | 10:00–10:50 | TYD 0111          | Discussion     |
| [GVPT170](https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170) | 0103             | Fri           | 13:00–13:50 | TYD 1101          | Discussion     |
| [ECON200](https://app.testudo.umd.edu/soc/202608/ECON/ECON200) | 0101             | Tue, Thu      | 09:30–10:45 | TYD 0130          | Lecture        |
| [ECON200](https://app.testudo.umd.edu/soc/202608/ECON/ECON200) | 0201             | Tue, Thu      | 11:00–12:15 | TYD 0130          | Lecture        |
| [ECON200](https://app.testudo.umd.edu/soc/202608/ECON/ECON200) | 0301             | Tue, Thu      | 12:30–13:45 | TYD 0130          | Lecture        |
| [HIST200](https://app.testudo.umd.edu/soc/202608/HIST/HIST200) | 0101             | Mon           | 09:00–09:50 | KEY 0106          | Blended course |
| [HIST200](https://app.testudo.umd.edu/soc/202608/HIST/HIST200) | 0101             | Fri           | 09:00–09:50 | TLF 2100          | Discussion     |
| [HIST250](https://app.testudo.umd.edu/soc/202608/HIST/HIST250) | 0101             | Tue, Thu      | 14:00–15:15 | ESJ B0322         | Class          |
| [HIST254](https://app.testudo.umd.edu/soc/202608/HIST/HIST254) | 0101             | Mon, Wed      | 14:00–15:15 | SKN 0104          | Class          |
| [HIST467](https://app.testudo.umd.edu/soc/202608/HIST/HIST467) | 0101             | Tue, Thu      | 11:00–12:15 | KEY 0100          | Class          |
| [SPAN103](https://app.testudo.umd.edu/soc/202608/SPAN/SPAN103) | 0101             | Mon, Wed, Fri | 10:00–10:50 | JMZ 0120          | Blended course |
| [MATH140](https://app.testudo.umd.edu/soc/202608/MATH/MATH140) | 0111             | Mon, Wed, Fri | 09:00–09:50 | HJP 0226          | Lecture        |
| [ANTH240](https://app.testudo.umd.edu/soc/202608/ANTH/ANTH240) | FC01             | Mon, Wed      | 18:00–19:15 | WDS 0104          | Evening class  |

The [registrar’s 2026–27 academic calendar, page 4](https://www.registrar.umd.edu/sites/default/files/2026-03/2026-2027%20Registration%20Guide.pdf#page=4) sets the instructional period from August 31 through December 11. The timetable skips weekends, September 7, October 12–13 and November 25–29. Wednesday’s online HIST200 meeting and additional online work in SPAN103 produce no classroom arrivals. MATH140 discussions outside this district are omitted.

## Simulation choices

- A fixed roster of 432 fictional students includes nine [Friday discussion groups](student-life.md) sharing the GVPT170 lecture. The October 14 lecture has 183 simulated attendees. These counts, individual names, friendships, travel plans and attendance are fictional.
- A course uses its listed building and floor. Room numbers beginning with 0 map to G. Each meeting in the sample schedule uses its numbered room. That includes the Friday sections in Tydings and Taliaferro 2100, which is outside the [general classroom index](room-photos.md). Building access, movement between floors and individual seats are approximations.
- Walking routes, time for the elevator and small differences in arrival and departure affect when a person is visible. Advancing the clock preserves active delays. Rewinding rebuilds scheduled activity while retaining recognition for this session. Other routines and unnamed classes are illustrative year-round campus activity.
- All meeting data ships locally in [studentCourses.ts](../src/studentCourses.ts). The simulator never connects to registration services or reads student records. Use Testudo for current course information.

## Checks

Run `node --test tests/studentLife.test.mjs tests/pedestrians.mjs` for timetable, route and room checks. With a local preview on port 4181, `node tests/social.mjs` walks to the south lawn and checks greetings, directions, recognition after time travel and the reset on reload.
