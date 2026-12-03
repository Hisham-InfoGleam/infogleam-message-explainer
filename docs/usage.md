# How to use InfoGleam Message Explainer

> For learning and testing only. Explanations may contain mistakes. Check
> against the official HL7 standard and test before using anything in
> production. Do not paste real patient data unless your organization allows
> it.

## Explain a message

1. Put an HL7 v2 message into the text box. You can:
   - paste it,
   - click **Open file** and pick a `.hl7`, `.txt`, `.dat` or `.msg` file, or
   - drag a file and drop it on the text box.
2. Click **Explain**, or press **Ctrl+Enter** (**Cmd+Enter** on a Mac).
   When you paste text that contains `MSH|`, or open a file, the tool
   explains it right away.
3. The tool shows the message type and version, the message view, and each
   segment (for example `MSH`, `PID`, `OBX`) with a list of its fields.

A file is read inside your browser. It is not uploaded anywhere.

No message at hand? Choose one in the sample list under the **Explain**
button. See [Try a sample](#try-a-sample).

On a wide screen, a line under the text box shows the **Ctrl+Enter** key
and the tip that you can drop a file on the box. On a phone this line shows
only the privacy note, and **Explain** is as wide as the screen.

### Message type and version

The bar above the message shows:

- **Message type**: the value of `MSH-9`, for example `ADT^A01^ADT_A01`, with
  a short meaning when the tool knows the code.
- **HL7 version**: the value of `MSH-12`, for example `2.5.1`, with a label:
  - **supported**: versions 2.3 to 2.9. The version notes cover these.
  - **older version**: 2.0, 2.1 and 2.2. The tool can read the message, but
    the version notes start at 2.3, and some fields may not exist in your
    version.
  - **unknown version**: any other value, or an empty `MSH-12`.
- **Explain as version**: the HL7 version the tool uses to explain the
  message (see below).
- **Reference: HL7 v2.9**: a small label, always shown. The field names,
  data types and repeat rules on the page follow HL7 v2.9.

### Explain as version

HL7 added fields and table codes in later versions, and changed some
rules. The list **Explain as version** next to the version label picks the
version the tool uses:

- **Auto (from MSH-12: 2.3)** uses the version in `MSH-12`. This is the
  default. When `MSH-12` is empty, unknown or older than 2.3 (for example
  2.2), Auto uses v2.9 and the bar shows a note. For a 2.0 to 2.2 message,
  the **Added in v2.x** warnings still compare with its own version.
- **2.3** to **2.9** explain the message as that version, whatever
  `MSH-12` says.

The tool does not store your choice. A new message starts with Auto.

The chosen version decides:

- the **Added in v2.x** warnings for fields,
- the warnings for table codes that are newer than the version, or that
  were removed before it,
- the message checks (see below).

Field names, data types and repeat rules are shown as in HL7 v2.9, for
every version. The label **Reference: HL7 v2.9** says so. When the version
in use is older than 2.9, one line right under the message view says it
too:

- With Auto: "This message says v2.5.1. Names, data types and repeat rules
  below follow HL7 v2.9. In older versions some of them differ."
- With a version you picked: "You chose v2.4. Names, data types and repeat
  rules below follow HL7 v2.9. In older versions some of them differ."

There is no line for v2.9, and none when Auto uses v2.9 (an empty, unknown
or newer `MSH-12`, or one older than 2.3). Many fields have a **Version
note** that says how they differ. The explanations, tips and version notes
are the same for all versions.

### Message checks

Under the version bar, a summary line says how well the message follows
the HL7 rules of the version used, for example "Checked against HL7 v2.9:
2 differences, 1 note". Click it to open or close the list.

The list is open when there is a problem or a difference, and folded when
there are only notes or nothing. On a phone it always starts folded.

**Three levels.** Each item has one of these levels. Each level has its own
icon, so you do not need to see the colours.

| Level | Meaning | Example |
| --- | --- | --- |
| **Problem** | The tool cannot read the message correctly. | The message does not start with `MSH`. |
| **Differs from HL7** | A rule of the version is broken. | A required field is empty. |
| **Note** | Allowed, or allowed with care, but worth knowing. | A local `Z` segment. |

The checks compare the message with the base HL7 standard only, not with
your partner's interface spec. Many real systems break small rules on
purpose, by agreement. So the list says "differs from HL7", never "wrong".

**What is checked:**

- The message structure: the first segment (`MSH`, or `FHS` or `BHS` for a
  batch file), the encoding characters in `MSH-2` (the number allowed
  changes by version), segment names, segment ends (HL7 uses CR; LF is a
  note), escape sequences such as `\F\` (the codes the version defines),
  more than one message in the text, and lines that start with spaces or
  tabs (a note for each such line: Mirth skips the spaces, but other
  systems may not read the line).
- The version in `MSH-12`: empty, unknown, older than 2.3, or a message
  that uses fields of a later version than it says.
- The fields of `MSH`, `EVN`, `PID`, `PV1`, `NK1`, `ORC`, `OBR`, `OBX`,
  `AL1`, `DG1`, `MSA`, `NTE`, `SPM` and `TQ1` in HL7 v2.9: a field after
  the last one, an empty required field, and a field that repeats more
  times than allowed. A field that holds only `""` (delete the value)
  counts as filled.
- The form of dates, times and numbers in these fields: `DT`, `DTM`, `NM`
  and `SI` (and `TS` and `TM` where a field has them), with the rules of
  the version (for example, from v2.8 a number needs a digit before the
  decimal point).
- Some codes in these segments, with the HL7 v2.9 code tables. Both
  checks give a note:
  - a country code with two letters, for example `US` in `PID-11.6`. HL7
    v2.9 uses the three-letter ISO 3166 codes (table 0399), for example
    `USA`. Many systems send two letters, so check what the receiver
    expects.
  - a code that is not in an HL7 table whose codes the tool all knows,
    for example the use code in `PID-13.2` (table 0201) or the specimen
    type in `SPM-4.1` (table 0487). For most HL7 tables the tool knows
    every code from HL7 Terminology (see [Code tables](#code-tables)). A
    site may add local codes to an HL7 table, so such a code can still be
    right.

  These two checks run for every version, and also without one, because
  their text names v2.9. They skip an empty value and `""`. They never
  look at the codes of user-defined tables. There is no "not in the table"
  note when part 3 of a coded value names another coding system than the
  HL7 table (for example `L` for a local code, instead of `HL70487`), and
  none for message types and trigger events that start with `Z` (they are
  for local use).
- Other segments get one note each: a local `Z` segment, or a segment the
  tool does not explain yet (for example `PD1`).

**The checks follow the version.** They use the version in **Explain as
version**. When you pick another version, they run again.

- The field checks need the field rules of the version. The tool has them
  for HL7 v2.9. For another version, the field checks do not run, and the
  summary line and the list say so. The other checks still run, with the
  rules of that version.
- The checks do not look at the v2.9 fields that are withdrawn (W), not
  used (X) or kept only for backward compatibility (B). The list says so.
  The explanation panel still marks a field that v2.9 withdrew (see
  [Field explanations](#field-explanations)).
- When `MSH-12` is empty, unknown or older than 2.3 and you use Auto, only
  the structure checks and the two code checks run. The field checks wait
  until you pick v2.9.

**Each item** shows the level, the line, the position, the field name and
one sentence. Click an item to open the explanation of that place. Click
**Why?** to read the rule and where it is in the HL7 standard, for example
"HL7 v2.9, chapter 3, PID attribute table". A few checks are the tool's
own hints, not HL7 rules, and **Why?** says so.

**Marks.** The message view underlines each place with a finding: a double
line for a problem, a wavy line for a difference and a dotted line for a
note, with a small sign after it. Point at the place, or move to it with
the keyboard, to read the sentence. Screen readers read it with the
field. The field list shows a small tag on the field. A field that was
added in a later version keeps its **Added in v2.x** tag.

**Buttons.** Show all items or only one level. **Copy the list** copies the
list as plain text: the version, then one line per item (level, line,
position, field name and sentence).

**The list never holds values from the message.** It shows positions,
rules, versions and counts only. So you can paste the copied list into a
ticket.

**Not checked yet:** the codes of user-defined and outside tables (and of
a few HL7 tables), segment order and required segments, parts inside
fields, lengths, conditional (C) rules, and local rules from your
partner's interface spec.

### The message view

The message view shows the message exactly as it is, one segment per line.
Segment names are bold and each segment type has its own colour. The
delimiters (`|`, `^`, `~`, `\` and `&`) are shown in a lighter colour.

- Point at any part to see its position and name, for example
  `PID-8 · Administrative Sex` or `PID-5.1 · Family Name`. The name is the
  HL7 v2.9 name.
- Click a field, a component or a sub-component to open its explanation.
- With the keyboard: press **Tab** to go into the view. The arrow keys move
  between fields (left and right) and segments (up and down). **Home** and
  **End** go to the first and last field of a segment. **Enter** or
  **Space** opens the explanation. **Esc** closes it.
- Long lines scroll sideways inside the view.

### The explanation panel

On a wide screen the panel is next to the message. On a phone or a narrow
window it slides up from the bottom; close it with the **×** button or
**Esc**.

The panel shows:

- The position and the name, for example `PID-8 · Administrative Sex`
- How often the field is used in real messages (common, sometimes used,
  rarely used, legacy), whether it repeats, and its data type with a short
  meaning, for example `CWE (coded with exceptions)`
- The value in this message, exactly as it is
- The Mirth path, with a **Copy Mirth path** button
- The explanation of the field (see below)

For a component, the header also says which field it belongs to, for
example `PID-5.1 · Family Name — part of PID-5 Patient Name`. The panel
then shows the component's data type and value, and the explanation of the
field.

When the component has its own code table in HL7 v2.9, the panel shows the
common codes of that table, with the code of the message marked. For
example, `MSH-9.2` (the event, such as `A01`) shows table 0003, `MSH-9.3`
(the message structure, such as `ADT_A01`) shows table 0354, and `PID-3.5`
(the identifier type, such as `MR`) shows table 0203. A component without
a table shows no code list. The code list of the field is not repeated
under a component.

### Field explanations

The explanation of a field can show:

- What the field means, in short and in more detail
- The data type and whether the field repeats, for example `CWE · repeats`,
  with a small **v2.9** mark (see below)
- **Added in v2.x**, when the field does not exist in older versions
- A warning when the field is newer than the chosen version (with Auto, the
  version in `MSH-12`)
- **Version note**: how the field differs between versions
- **In real projects**: advice from practice. This is not part of the HL7
  standard.
- An example value
- Common codes from the code table, with the code in this message
  highlighted (see [Code tables](#code-tables))
- A calm hint about a code, when it needs a second look (see
  [Code tables](#code-tables))

Field names, data types and rules are shown as in HL7 v2.9 (see
**Explain as version**). On the Arabic page the field name stays in Arabic;
the English HL7 v2.9 name is shown as "HL7 name".

The small **v2.9** mark beside a data type, in the panel of a field or a
component, says that it is the data type in HL7 v2.9. Screen readers read
it as "Data type in HL7 v2.9". There is no mark when the tool cannot say
which version a data type comes from: for the data types that v2.9 no
longer has (`CE`, `TS`, `TQ` and `SPS`), for example `ORC-7` (`TQ`), and
for their components.

A field that HL7 v2.9 withdrew, for example `PID-13` (home phone number),
shows the small text **withdrawn in v2.9** instead of the mark. Its
components get no mark either. Only the number of such a field stays in
HL7, so the numbers of the later fields do not change.

### Code tables

A code list belongs to an HL7 code table, for example table 0001 for
`PID-8`. The caption says what kind of table it is in HL7 v2.9:

| Caption | Kind of table |
| --- | --- |
| "Common codes from HL7 table 0003" | HL7 defines the codes. A site may add local codes. |
| "Codes HL7 suggests for user-defined table 0004" | Each site may use its own codes. HL7 only suggests these. |
| "Table 0399: ISO 3166 country codes with three letters" | Another organization defines the codes. There is no list. |

A field and its component share one list when they use the same table, for
example `EVN-1` and `MSH-9.2` (table 0003). The lists are short: they show
common codes, not the whole table.

**The full list.** When HL7 Terminology has more codes for the table than
the short list, a button under the list says, for example, **Show all 384
codes**. Click it to see every code of the table with its meaning, sorted
by code. The code of the message is marked, also when it is not in the
short list. A long
list has a box **Find a code or meaning** and scrolls in its own box. Click
**Hide the full list** to close it. A table without a short list shows the
button alone, for example **Show all 57 codes of HL7 table 0371**. For a
user-defined table the button says "codes HL7 suggests".

HL7 Terminology is the current set of code lists of HL7, for all v2
versions. So a full list can have codes that are not in the version of
your message. The meanings are in English, as HL7 Terminology gives them,
also on the Arabic page. The full lists are a second file of the page. It
loads from the same site the first time you open a full list. No other
site is used.

Under the list, a calm hint can say that a code needs a second look. It
is not a warning:

- **Two letters.** A country code with two letters, for example `US` in
  `PID-11.6`, `MSH-12.2` or `MSH-17`. HL7 v2.9 uses the three-letter ISO
  3166 codes in table 0399, for example `USA`. Many systems send two
  letters, so check what the receiver expects.
- **Not in the table.** For most HL7 tables the tool knows every code:
  the list of HL7 Terminology for the table holds every code of HL7 v2.9.
  For a few small HL7 tables the short list holds every code. A code that
  is not in the list gets the hint, for example "This code is not in HL7
  table 0201 (v2.9)." A site may add local codes, so the code can still
  be right.

There is no hint for an empty value, for `""`, for a user-defined table,
or for a table defined outside HL7. There is no "not in the table" hint
when part 3 of a coded value (the name of the coding system) names
another system than the HL7 table, for example `L` instead of `HL70487`,
and none for message types and trigger events that start with `Z`. The
hints follow HL7 v2.9 and show for every version. The message checks list
the same places as notes.

### Component names

Components and sub-components have names too, for example `PID-5.1` is
"Family Name" and `PID-3.4.1` is "Namespace ID". The names come from HL7's
data type tables and follow HL7 v2.9. Four data types are not in v2.9
(`CE`, `TS`, `TQ` and `SPS`): their names follow the last version that has
them, and their components get no **v2.9** mark. The names are in English
only, also on the Arabic page. The tool finds them through the field's
HL7 v2.9 data type. Some data types have no names yet, for example `VID`
in `MSH-12` and `MOC` in `OBR-23`.

### Segments

Each segment block shows the segment name and title, for example
`PID Patient Identification`, and a one-line summary. Click **More** to read
more about the segment. The tool explains 14 segments: `MSH`, `EVN`, `PID`,
`PV1`, `NK1`, `ORC`, `OBR`, `OBX`, `AL1`, `DG1`, `MSA` (the answer in an
acknowledgment), `NTE` (a note for the segment above it), `SPM` (a
specimen) and `TQ1` (the timing of an order). Segments that the tool does
not explain yet (for example `PD1` or Z-segments) show "No explanation
yet".

The segment buttons above the list jump to a segment.

### The field list

Each row has:

- **Position**: where the value is in the message. `PID-5` means segment
  `PID`, field 5. `PID-5.1` means component 1 of that field. `PID-3[2].1`
  means the second repetition of `PID-3`, component 1.
- **Name**: the HL7 v2.9 field name, and a label that says how often the
  field is used in real messages. Click the name to open the explanation
  panel.
- **Value**: the text at that position.
- **Mirth path**: the same position written for Mirth Connect or Open
  Integration Engine (OIE) JavaScript, for example
  `msg['PID']['PID.5']['PID.5.1']`. The small copy button at the end of the
  row copies it. On a computer the button shows when you point at the row
  or move to it with the keyboard.

Components and sub-components are folded under their field. Click the
small **3 parts** button to show them. When you click a component in the
message view, its field opens in the list.

On a phone each row is a card: the position, name and label on top, the
value below.

Empty fields are not shown.

### Find a field

Type in **Find a field** to filter the list. You can type:

- a position, for example `PID-3`, `pid 3` or `PID.3` (this also finds its
  components, such as `PID-3.1`),
- a segment, for example `OBX`,
- a name in English (the HL7 v2.9 name) or Arabic, for example
  `Patient Name` or `اسم المريض`.

Arabic-Indic digits work too: `PID-٣` finds `PID-3`.

The tool shows the number of matches. Press **Esc** to clear the search.

### Notes on numbering

- All numbers start at 1, as in the HL7 standard.
- In `MSH`, field 1 is the field separator (`|`) and field 2 is the
  encoding characters (`^~\&`). So the sending application is `MSH-3`.
- In a Mirth path, a second repetition or a second segment uses index `[1]`,
  because Mirth counts these from 0. Example: the second `OBX` segment is
  `msg['OBX'][1]`.

## Try a sample

Under the **Explain** button is the line **No message at hand? Try a
sample:** with a list of samples. The list has three groups:

- **Lessons**: the samples of the lessons, by lesson number, for example
  "Lesson 1: patient admission (ADT^A01)". It comes first.
- **Patient admission and registration**
- **Lab orders and results**

In the last two groups the oldest HL7 version comes first. Each name says
what the message is in plain words, then its type and version, for example
"Patient admit (ADT^A01, v2.3)".

Choose a sample, and the tool puts it in the text box and explains it right
away.

The tool never replaces your own message without asking:

| What is in the text box | What happens when you choose a sample |
| --- | --- |
| Nothing, or only spaces | The sample is loaded. |
| A sample that you did not change | The sample is loaded. |
| A sample that you changed or masked | The tool asks first. |
| A message that you pasted or typed | The tool asks first. |
| A message from a file that you opened or dropped | The tool asks first. |

The question says "This replaces the message in the box." Click
**Replace** to load the sample, or **Cancel** (or press **Escape**) to keep
your message.

When you change the text or open a file, the list shows "Choose a sample…"
again.

The samples use made-up data only. They cover HL7 versions 2.2 to 2.9. The
v2.3 sample fills `EVN-7`, a field added in v2.4, on purpose, so you can
see the version warning.

The lesson 1 sample is a short patient admission (`ADT^A01`) in v2.5.1,
with `MSH`, `EVN`, `PID` and `PV1`. The message checks find no problems
in it.

The v2.9 sample `ADT^A04` (register a patient) has two mistakes on
purpose, so you can see the field checks at work: the birth date in `PID-7`
does not exist (31 February), and the required field `PV1-2` (patient
class) is empty. The message checks list both.

Two v2.9 samples go together: a lab order (`OML^O21`) with the timing of
the order (`TQ1`), a note (`NTE`) and the specimen (`SPM`), and the
acknowledgment of that order (`ACK^O21`, with `MSA`). In the
acknowledgment, `MSA-2` holds the message control ID (`MSH-10`) of the
order. The message checks find no problems in them.

## Mask patient data

The **Mask patient data** and **Copy masked message** buttons are next to
**Explain**. They show when the text box holds a message.

Click **Mask patient data** to replace common patient identifiers with fixed
fake values. Masked fields are highlighted in the message view and in the
list.

The tool masks these fields:

| What | Fields |
| --- | --- |
| IDs and numbers. Only the ID number (component 1) is replaced. The other parts stay, for example the assigning authority. | `PID-2`, `PID-3`, `PID-4`, `PID-18` (account number), `PID-20` (driver's license), `PID-21`, `NK1-12`, `NK1-33`, `PV1-19` (visit number), `PV1-50`, `MRG-1` to `MRG-6` |
| Names | `PID-5`, `PID-6` (mother's maiden name), `PID-9` (alias), `NK1-2`, `NK1-26`, `NK1-30` (contact person), `MRG-7` |
| Dates | `PID-7` (birth), `PID-29` (death), `NK1-16` (birth) |
| Addresses | `PID-11`, `NK1-4`, `NK1-32` |
| Phones and email | `PID-13`, `PID-14`, `PID-40`, `NK1-5`, `NK1-6`, `NK1-31`, `NK1-40`, `NK1-41` (`PID-40`, `NK1-40` and `NK1-41` are from v2.7) |
| Social security numbers | `PID-19`, `NK1-37` |
| Birth places | `PID-23`, `NK1-38` |

Empty fields and fields with only `""` stay as they are.

**Masking is not complete.** Only fields in `PID`, `NK1`, `PV1` and `MRG`
are masked. Free text such as `OBX-5` and `NTE` is not masked. Other
segments, for example `PD1`, `GT1`, `IN1` and Z-segments, are not masked
either. Always check the result yourself.

When you click **Mask patient data** again and there is nothing new to
mask, the status says "Already masked." and the masked fields stay
highlighted.

Click **Copy masked message** to copy the masked message to your clipboard.

## Line endings

The HL7 standard ends each segment with a single carriage return (CR).
Text boxes in web browsers change line endings to line feed (LF). The tool
accepts CR, LF and CRLF. The message checks show LF and CRLF as a note.

## Messages from emails, logs and JSON

Messages copied from other places often have extra characters. The tool
reads the message anyway. It never changes your text on its own.

- **A byte order mark (BOM)** at the start of a file, and **MLLP frame
  characters** around the message (a vertical tab before it, and the
  character U+001C after it): the tool skips them. The summary line above
  the message view says so.
- **Several MLLP-framed messages in one text**, for example from a log: the
  tool skips the frame characters between the messages too, so each `MSH`
  is read as `MSH`. The message checks note that the text holds more than
  one message.
- **Lines that start with spaces or tabs**, for example from an email: the
  tool reads the segment without them. The message checks show a note for
  each such line, because some receiving systems may not read such a
  line (Mirth skips the spaces). Remove the spaces before you send the message.
- **Segment ends written as text**: in JSON and in database logs, a message
  is often one line, with the text `\r` or `\n` where each segment ends.
  The tool shows a hint under the summary line, with the button **Fix the
  segment ends**. The button changes these texts into real segment ends in
  the text box, then explains the message again. It changes only a `\r` or
  `\n` that comes right before a segment name (for example `\rPID|`) or at
  the end of the text.

## Language

Click **العربية** to switch the page to Arabic (right-to-left). Click
**English** to switch back. The explanations are in both languages. The
message view, positions and Mirth paths stay left-to-right. The Terms,
Privacy and Credits pages are in English only.

## Dark mode

The page follows the light or dark setting of your device.

## The InfoGleam website

The top of the page has two ways to the InfoGleam website
(https://infogleam.com/):

- the InfoGleam symbol, left of the tool's name (right of it in Arabic);
- the **InfoGleam website** link, next to the language button.

Both open the website in a new tab. The tool stays open in its own tab,
with your message still in the box.

The tool's name takes you to the main page of the tool, for example from
the Terms page.

## Credits and source code

The footer links to the Terms, Privacy and Credits pages, and to the source
code. The Credits page lists where the field data, the code lists (HL7
Terminology) and the Arabic font come from, and their licenses.
