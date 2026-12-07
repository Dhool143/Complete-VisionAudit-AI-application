
# AI Prompt Audit Log

## Project: VisionAudit AI

**Student:** Fathiya Yoosef  
**Course:** AI Engineering  
**Assignment:** Week 8 – Full-Stack Multimodal Application

## 1. Purpose

During the development of VisionAudit AI, I used AI assistance
to generate code, troubleshoot errors, and understand how
multimodal applications work.

However, not all AI-generated solutions worked correctly.
I reviewed, tested, and corrected the generated code throughout
the development process.

## 2. Issue One: Visual Grounding Prompt

### Original Prompt

Create a multimodal AI engine that analyzes screenshots,
identifies usability and accessibility issues, and returns
normalized bounding box coordinates.

### Problem Identified

The original system prompt focused too heavily on UI/UX
screenshots. When I uploaded a regular image containing
everyday objects, the model did not provide the expected
visual grounding results.

### Before

The system prompt focused on usability and accessibility
issues instead of supporting general visual analysis.

### Correction

I updated the system prompt to support general image
analysis and instructed the model to identify visible objects
and return structured bounding box coordinates.

The updated instructions required:

- Identifying objects that are actually visible.
- Returning normalized coordinates between 0 and 1000.
- Including object labels and severity levels.
- Using a consistent bounding box format.

### After

The application successfully detected objects such as:

- Laptop
- Smartphone
- Coffee cup
- Desk lamp
- Cat

### Validation

I uploaded an image and verified that the application
displayed object labels and bounding boxes.

Some coordinates were still approximate, which demonstrates
that AI-generated visual grounding is not always precise.

### Lesson Learned

AI prompts must clearly define the expected behavior
and output format. AI-generated coordinates must also
be validated and visually inspected.

## 3. Issue Two: Image Upload Component

### Original Prompt

Create a React image uploader that supports PNG and JPEG
files with a styled upload area.

### Problem Identified

The generated component used a hidden file input and a
custom upload area. During browser testing, clicking
the upload area did not reliably open the file selection
dialog.

### Before

The file input was hidden, and users depended on the
custom upload area to select an image.

### Correction

I replaced the hidden file input with a visible native
file input and connected the selected file to the
application state.

I also retained image type and file size validation.

### After

Users could select an image using the Choose File button,
and the selected image appeared in the visual grounding panel.

### Validation

I successfully uploaded a JPEG image and received AI analysis
with bounding boxes.

### Lesson Learned

AI-generated user interface components should be tested
in an actual browser. A visually attractive design does
not guarantee that the functionality works correctly.

## 4. Issue Three: Clear Text Button

### Original Prompt

Add a button that allows users to clear their written
instructions without refreshing the application.

### Problem Identified

During integration, the Clear Text label was placed inside
the Analyze Image button instead of being implemented as
a separate button.

### Before

```tsx
<button onClick={handleAnalyze}>
  Clear Text
  Analyze Image
</button>
```

This did not provide an independent text-clearing action.

### Correction

I created a separate button connected to the query state.

### After

```tsx
<button
  type="button"
  onClick={() => setQuery("")}
>
  Clear Text
</button>
```

The Analyze Image button remained separate and continued
to call the analysis handler.

### Validation

The application displayed two separate buttons.
The Clear Text button was connected to the query state.

### Lesson Learned

Each user interface action should have its own event
handler and clearly defined responsibility. AI-assisted
code must be reviewed during integration.

## 5. Additional Technical Challenges

### Python Dependency Compatibility

I encountered a dependency compatibility issue involving
the OpenTelemetry API.

I resolved the issue by using a compatible version:

```bash
uv add "opentelemetry-api<1.46.0"
```

The backend successfully started after the dependency
was corrected.

### Browser Microphone Permissions

Audio recording initially failed in Firefox because of
a browser or platform permission issue.

I tested the application in Google Chrome, where audio
recording and Whisper transcription worked successfully.

### Docker Configuration

The initial Docker build failed because the backend
Dockerfile was missing from the expected location.

After creating the Dockerfile in the correct directory,
both frontend and backend Docker images built successfully.

A subsequent container startup attempt encountered a
port conflict because port 3000 was already occupied.

This demonstrated the importance of checking existing
processes before starting containerized applications.

## 6. Testing and Verification

I ran the backend automated test suite using:

```bash
uv run pytest -v
```

Result:

8 tests passed.

I also performed manual browser testing for:

- Image uploading
- Audio recording
- Voice transcription
- AI-generated visual analysis
- Bounding box rendering
- Processing telemetry

One successful multimodal analysis produced the following
performance measurements:

| Metric | Duration |
|---|---:|
| Audio transcription | 2046.44 ms |
| Time to first token | 1215.34 ms |
| Total processing time | 6520.56 ms |

## 7. Responsible AI Usage

I used AI as a development assistant rather than treating
its output as automatically correct.

I reviewed generated code, investigated errors, tested
functionality, corrected implementation problems, and
documented limitations.

I also protected my OpenAI API key using environment
variables, .gitignore, and .dockerignore files.

## 8. Final Reflection

This assignment helped me understand that building an
AI-powered application requires more than connecting
to an AI model.

Developers must validate model responses, manage application
state, handle errors, test browser functionality, and
verify the behavior of the complete system.

I learned that AI-generated code can accelerate development,
but human review, testing, and debugging remain essential
for building reliable software.
