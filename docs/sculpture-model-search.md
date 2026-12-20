# Scanned landmarks on McKeldin Mall

Checked 20 December 2026. **Keep the current dimensions provisional.** A scan explicitly identifies the McKeldin Testudo, and the engineering school published a printable model. Neither source supplies a reliable scale for the installation. The nearby sundial has independent dimensional controls.

## Which Testudo?

[University Archives’ account](https://today.umd.edu/for-testudo-a-happy-90th) distinguishes the 1933 bronze, placed outside McKeldin Library in 1965, from later copies and a different version at Van Munching. [Maryland Today](https://today.umd.edu/wheres-testudo) corroborates the location. [UMD’s Arboretum](https://arboretum.umd.edu/testudo) specifies the East Terrace and confirms that the bronze statues stand on different bases. Its example photograph is of Van Munching. Selecting by the mascot’s name alone can also conflate the statue with the [much larger topiary](https://arboretum.umd.edu/topiary-testudo).

[Direct Dimensions](https://sketchfab.com/dirdim) published two objects on 19 December 2014. Their separate records matter.

| Model | Public catalog metadata | Evidence for use |
| --- | --- | --- |
| [University of Maryland Testudo Statue with base](https://sketchfab.com/3d-models/university-of-maryland-testudo-statue-with-base-d53c56283f3440cfa6c0a31b7752b3aa) | [749,654 faces, 374,823 vertices, one material, zero textures](https://api.sketchfab.com/v3/models/d53c56283f3440cfa6c0a31b7752b3aa) | **Best identity match.** Direct Dimensions explicitly names the installation outside McKeldin Library and describes a 3D scan. No survey scale or campus transform appears in the record. |
| [University of Maryland Testudo Statue](https://sketchfab.com/3d-models/university-of-maryland-testudo-statue-ab1411bdfe324f21a0b5e5593554c345) | [749,995 faces, 375,002 vertices](https://api.sketchfab.com/v3/models/ab1411bdfe324f21a0b5e5593554c345) | The description is empty. Location and relationship to the other file are unconfirmed. The two publications share a creator and date, so they cannot independently validate one another. |

Both metadata records offer downloads under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Anonymous requests to both [official download endpoints](https://sketchfab.com/developers/download-api/downloading-models) returned HTTP 401. Only catalog metadata was inspected. No signed links, viewer assets or credentials were used. For any future authorized import, credit Direct Dimensions with the specific title, source and license, and document modifications. Keep any separate rights in the sculpture and university marks under review. Do not transfer that license to the university’s print file.

## Measuring the Terrapin Works miniature

The former university downloads page redirects to the lab homepage. Its [22 July 2019 archived catalog](https://web.archive.org/web/20190722144840/https://terrapinworks.umd.edu/about/downloads#stl-files) linked a public [Testudo_Large.stl](https://s3.amazonaws.com/cdn.terrapin.works/media/stl/Testudo_Large.stl). The object still responded directly. The catalog gave no express redistribution license. I measured the offered file as a stream and retained only numerical observations. No mesh or derived asset was imported.

[William Starshak’s 2019 dissertation](https://api.drum.lib.umd.edu/server/api/core/bitstreams/b66a1553-40a0-44d0-80ad-20fd8c4b8fe2/content#page=172), §7.6, figure 7.28 and reference 51, identifies that downloads page. It describes a 749,992-face file for a small wind-tunnel test, with scale inferred from images. Its count differs from all three current records. The file used for that experiment cannot be identified from face count alone.

The binary STL returned 59,028,934 bytes, last modified 1 March 2018, with SHA-256 `a460dd4dbce91d4ab324d0985a99fab281b9c622b001e6c933ab01f09d4acfa6`. Read the 32-bit little-endian count at byte 80, then the three vertex triples after each facet normal in the 50-byte records. The count was 1,180,577 and the length equals 84 + 50 × count. Two bounded passes agreed on the overall extremes.

| File axis | Minimum | Maximum | Span |
| --- | ---: | ---: | ---: |
| X | −36.0077 | 35.0077 | 71.0154 |
| Y | −27 | 27 | 54 |
| Z | 0 | 68.7582 | 68.7582 |

The STL has no explicit unit. Its extents round to [Terrapin Works’ cost example](https://terrapinworks.umd.edu/pricing), 54 × 71 × 69 mm in width, length, height order. This agreement supports interpreting the units as print millimeters. The [lab’s stock dimensions and customization options](https://terrapinworks.umd.edu/services/order-testudo-statues) reinforce the difference between a souvenir and a measured installation. No known full-size factor connects the two.

## Comparison with the simulator

For the [current terrapin](../src/terrapin.ts), I evaluated the original geometry in memory with ground height zero and no textures. The stone batch spans 1.530 × 1.090 m on the ground plane, from −0.151 to +0.988 m vertical. The bronze batch including its oval support spans 1.387 × 0.902 m, from +0.986 to +1.491 m. Only the height above local ground enters the comparison. [Collision and ground shade](../src/fixtures.ts) use the base at x = −198.6, z = 3.8 m. The nose points along +X, toward the Mall. Its interaction center is 0.61 m ahead of the origin.

In the print, the flat foot at Z = 0 makes +Z the likely up axis. The forward projection at X = −36.008, Y = −3.449, Z = 62.521 is consistent with a raised head toward −X. No compass heading follows from those coordinates. Compare the extreme **relative to the foot**, whose X range is −30.992 to +35.008. The file origin is off center.

| Dimensionless check | UMD print | Simulator |
| --- | ---: | ---: |
| Foot width / length | 54 / 66 ≈ 0.818 | 1.090 / 1.530 ≈ 0.712 |
| Visible height / foot length | 68.758 / 66 ≈ 1.042 | 1.491 / 1.530 ≈ 0.975 |
| Forward reach past the foot / foot length | +5.015 / 66 ≈ +7.6% | −0.049 / 1.530 ≈ −3.2% |

These are useful tests for a side photograph. The STL pedestal may have been redesigned for printing. Neither its step profile nor its lateral offset establishes an error in the real-world fit. Measure the installed plinth length and width, hold out the nose reach and top elevation as cross-checks, and register the front edge against the library steps before changing any dimensions. A revised mesh would also need a check of the touch prompt, collision footprint, shading and the [bronze camera](../src/explore.ts).

## Other repositories and landmarks

- Searches of indexed [NIH 3D](https://3d.nih.gov/about) and former NIH 3D Print Exchange records found no matching campus object. Indexed [Smithsonian 3D](https://3d.si.edu/explore) and [Collections Search Center](https://collections.si.edu/) results included biological specimens. Direct Smithsonian searches returned HTTP 403, so coverage remains incomplete.
- [UMD Robotics](https://robotics.umd.edu/news/story/faculty-spotlight-steve-mitchell) documents student laser scans of campus landmarks. I found no linked, reusable Testudo survey in that account. The [McKeldin map collection tour](https://mapcollection3d.umd.edu/) covers a library collection. It supplies no verified bronze control.
- [STLFinder’s Testudo listings](https://www.stlfinder.com/3dmodels/testudo-statue/) surface Thingiverse remixes, including a newer style and a merged print. Their original scan lineage, scale and permissions were unverified. Searches of Printables, MyMiniFactory, Polycam, Scaniverse, GitHub, Zenodo, MorphoSource and Open Heritage 3D yielded no better attributable match. These were discovery searches, not exhaustive inventories.
- No comparable authorized scan surfaced for ODK Fountain or the Mall sundial. The [North American Sundial Society](https://sundials.org/index.php/sundial-registry/onedial/260) gives a 25 ft dial and 6 ft 6 in gnomon, matching the [3.81 m radius](../src/approach.ts) and [1.9812 m nominal tip](../src/sundial.ts). [UMD’s restoration account](https://cmns.umd.edu/news-events/news/umd-sundial-fix-date-markers) documents bent metal and reset date markers. The [existing study](fountain-study.md) distinguishes nominal dimensions from modeled details. No scale change is warranted there.
