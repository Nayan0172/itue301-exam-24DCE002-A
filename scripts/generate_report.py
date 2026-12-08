from pathlib import Path
import subprocess
import textwrap
import unicodedata
import shutil


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "24DCE002_SetA_Report.pdf"
WIDTH = 595
HEIGHT = 842
MARGIN = 44


def ascii_text(value):
    return unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")


def escape_pdf(value):
    return ascii_text(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class Page:
    def __init__(self, number, title, subtitle):
        self.commands = []
        self.text(MARGIN, 43, title, 22, bold=True, color=(0.10, 0.19, 0.36))
        self.text(MARGIN, 66, subtitle, 9, color=(0.38, 0.44, 0.54))
        self.line(MARGIN, 78, WIDTH - MARGIN, 78, (0.82, 0.86, 0.91))
        self.text(MARGIN, 817, "ITUE301 | SwiftParcel | Set A", 8, color=(0.47, 0.52, 0.61))
        self.text(WIDTH - MARGIN - 18, 817, str(number), 8, color=(0.47, 0.52, 0.61))

    def text(self, x, top, value, size=10, bold=False, color=(0.18, 0.23, 0.32)):
        font = "F2" if bold else "F1"
        y = HEIGHT - top - size
        self.commands.append(
            f"BT /{font} {size} Tf {color[0]} {color[1]} {color[2]} rg "
            f"1 0 0 1 {x} {y} Tm ({escape_pdf(value)}) Tj ET"
        )

    def line(self, x1, top1, x2, top2, color=(0.82, 0.86, 0.91), width=0.8):
        y1 = HEIGHT - top1
        y2 = HEIGHT - top2
        self.commands.append(
            f"{color[0]} {color[1]} {color[2]} RG {width} w {x1} {y1} m {x2} {y2} l S"
        )

    def box(self, x, top, width, height, fill=(0.96, 0.97, 0.99), stroke=(0.78, 0.82, 0.89)):
        y = HEIGHT - top - height
        self.commands.append(
            f"{fill[0]} {fill[1]} {fill[2]} rg {stroke[0]} {stroke[1]} {stroke[2]} RG "
            f"0.8 w {x} {y} {width} {height} re B"
        )

    def paragraph(self, x, top, value, width, size=10, leading=14, color=(0.18, 0.23, 0.32)):
        chars = max(24, int(width / (size * 0.52)))
        lines = textwrap.wrap(ascii_text(value), width=chars, break_long_words=True)
        for index, line in enumerate(lines):
            self.text(x, top + index * leading, line, size, color=color)
        return top + len(lines) * leading

    def section(self, x, top, title):
        self.text(x, top, title, 12, bold=True, color=(0.16, 0.31, 0.58))
        return top + 20

    def bullet(self, x, top, value, width, size=9, leading=12):
        self.text(x, top, "-", size, bold=True, color=(0.16, 0.36, 0.75))
        return self.paragraph(x + 13, top, value, width - 13, size, leading) + 4


def create_pages(commit_sha):
    pages = []

    page = Page(1, "SwiftParcel Courier Booking & Tracking System", "ITUE301 Advanced Web Development Frameworks | Practical Examination | Set A")
    page.text(MARGIN, 115, "Roll number: 24DCE002", 12, bold=True)
    page.text(MARGIN, 137, "Batch: A", 12, bold=True)
    page.text(MARGIN, 159, "Database setup: Local MongoDB", 12, bold=True)
    page.text(MARGIN, 181, "Repository: github.com/Nayan0172/itue301-exam-24DCE002-A", 10, color=(0.16, 0.36, 0.75))
    page.box(MARGIN, 220, WIDTH - 2 * MARGIN, 125, fill=(0.94, 0.97, 1.0))
    y = page.section(MARGIN + 18, 238, "Project overview")
    page.paragraph(MARGIN + 18, y, "SwiftParcel is a React/Vite courier booking frontend connected to a Node.js/Express API and MongoDB through Mongoose. Customers can register, log in, book parcels, view shipment status, and cancel eligible bookings. Agents manage hub availability and advance parcel status.", WIDTH - 2 * MARGIN - 36, 10, 15)
    y = page.section(MARGIN, 377, "Task completion summary")
    for item in [
        "Task 1 - React component architecture, routing, authentication context, protected pages, parcel forms/cards, status filters, and lazy AgentPanel.",
        "Task 2 - Express API, JWT authentication, role authorization, request logging, validation, and structured error responses.",
        "Task 3 - Three Mongoose models, local MongoDB connection, idempotent hub seeds, parcel charge/tracking rules, ownership, and status progression.",
        "Task 4 - 60-second hub cache with invalidation and non-blocking EventEmitter notification simulation.",
        "Task 5 - README, measured bundle/cache tables, verification notes, screenshot capture checklist, and this report.",
    ]:
        y = page.bullet(MARGIN, y, item, WIDTH - 2 * MARGIN, 9, 12)
    page.text(MARGIN, 770, f"Implementation commit before report artifact: {commit_sha}", 8, color=(0.42, 0.47, 0.56))
    pages.append(page)

    page = Page(2, "Frontend and Backend Implementation", "Tasks 1 and 2 | React application, API, and security")
    y = page.section(MARGIN, 104, "Task 1 - Frontend")
    for item in [
        "React Router defines /, /book, /my-parcels, and agent-only /agent routes. AuthContext stores customer, token, and role in session storage and clears expired sessions.",
        "ParcelCard displays shipment values, status-colour badges, express tag, and a booked-only cancel action.",
        "Booking inputs are controlled; the estimate is calculated during render. The server independently calculates the saved charge.",
        "MyParcelsPage fetches once, filters in memory, and applies cancellation responses directly to state.",
        "AgentPanel is loaded by React.lazy and Suspense; unauthorized non-agent users return to /my-parcels.",
    ]:
        y = page.bullet(MARGIN, y, item, WIDTH - 2 * MARGIN, 9, 12)
    y += 6
    y = page.section(MARGIN, y, "Task 2 - API and authentication")
    for item in [
        "Public registration fixes the role to customer; bcryptjs hashes passwords and login issues one-hour JWTs.",
        "authGuard verifies Bearer tokens; authorize protects customer and agent endpoints. Password hashes are never returned.",
        "Eight documented REST endpoints cover registration, login, hubs, booking, parcel listing, owner cancellation, hub updates, and agent status updates.",
        "The API returns structured JSON errors. Validation, duplicate-key, cast, auth, role, and not-found cases use appropriate HTTP status codes.",
    ]:
        y = page.bullet(MARGIN, y, item, WIDTH - 2 * MARGIN, 9, 12)
    y += 6
    y = page.section(MARGIN, y, "Request middleware sequence")
    page.paragraph(MARGIN, y, "Global request logger -> JSON body parser -> API routers -> JSON 404 handler -> final error handler. The logger captures the response finish event and records method, full path, status, and response time.", WIDTH - 2 * MARGIN, 9, 13)
    pages.append(page)

    page = Page(3, "MongoDB, API Rules, and Test Evidence", "Tasks 2 and 3 | Persistence, validation, and business logic")
    y = page.section(MARGIN, 104, "Task 3 - MongoDB and parcel rules")
    for item in [
        "Customer, Hub, and Parcel use Mongoose timestamps. Parcel references its customer and origin hub and has the { customerId: 1, createdAt: -1 } index.",
        "Seed script upserts three hubs; repeat execution leaves the same records. One seed hub is non-operational.",
        "Booking validates destination, numeric weight (0.1-30 kg), service, and an operational origin hub before saving.",
        "The API ignores client charge values, rounds the standard/express formula, generates an SP tracking ID, and returns 201.",
        "Cancellation is owner-only and allowed only from booked. Agent delivery updates allow exactly one forward status step.",
        "GET /parcels/my filters by the authenticated customer, sorts newest first, and populates hub name/city.",
    ]:
        y = page.bullet(MARGIN, y, item, WIDTH - 2 * MARGIN, 9, 12)
    y += 6
    y = page.section(MARGIN, y, "Database validation evidence")
    page.box(MARGIN, y, WIDTH - 2 * MARGIN, 74, fill=(0.94, 0.98, 0.95), stroke=(0.76, 0.87, 0.79))
    page.paragraph(MARGIN + 14, y + 12, "Executed integration test: duplicate customer registration returned HTTP 409; an invalid six-digit hub pincode triggered a Mongoose ValidationError; invalid parcel weight and invalid ObjectId returned HTTP 400. Test data was created in a unique temporary database and that database was dropped after completion.", WIDTH - 2 * MARGIN - 28, 9, 12)
    y += 92
    y = page.section(MARGIN, y, "Test results")
    page.paragraph(MARGIN, y, "npm test: passed (one integration scenario covering auth, authorization, hub cache/invalidation, booking, charge calculation, parcel listing, owner cancellation, status transitions, validation, and 404). Local MongoDB connection and seed were verified; repeated seed count remained three.", WIDTH - 2 * MARGIN, 9, 13)
    pages.append(page)

    page = Page(4, "Performance, Cache, and Scaling", "Tasks 4 and 5 | Measurements from this workspace")
    y = page.section(MARGIN, 104, "Lazy-loading bundle comparison")
    page.text(MARGIN, y, "Build", 9, bold=True)
    page.text(230, y, "Main JS", 9, bold=True)
    page.text(360, y, "AgentPanel chunk", 9, bold=True)
    y += 15
    for row in [
        ("Before lazy loading", "196.31 kB (64.33 gzip)", "No"),
        ("After lazy loading", "197.35 kB (64.81 gzip)", "0.35 kB (0.23 gzip)"),
    ]:
        page.line(MARGIN, y - 2, WIDTH - MARGIN, y - 2)
        page.text(MARGIN, y + 3, row[0], 8)
        page.text(230, y + 3, row[1], 8)
        page.text(360, y + 3, row[2], 8)
        y += 23
    y += 10
    page.paragraph(MARGIN, y, "The lazy build emits a separate AgentPanel chunk. In this small example, loader overhead increased the main bundle by 1.04 kB; the page chunk is deferred, not removed from total bytes.", WIDTH - 2 * MARGIN, 8, 11)
    y += 40
    y = page.section(MARGIN, y, "Hub cache timing")
    table = [
        ("MISS 1", "30.41 ms"), ("MISS 2", "5.91 ms"), ("MISS 3", "4.84 ms"),
        ("Average MISS", "13.72 ms"), ("HIT 1", "2.87 ms"), ("HIT 2", "2.59 ms"),
        ("HIT 3", "2.45 ms"), ("Average HIT", "2.64 ms"),
    ]
    for label, value in table:
        page.text(MARGIN + 4, y, label, 8, bold=label.startswith("Average"))
        page.text(210, y, value, 8, bold=label.startswith("Average"))
        y += 15
    y += 5
    page.paragraph(MARGIN, y, "Measured using three actual loopback Supertest MISS requests (cache cleared before each) and three HIT requests. The local average HIT was faster than the MongoDB-backed MISS; measurements depend on machine and database load.", WIDTH - 2 * MARGIN, 8, 11)
    y += 45
    y = page.section(MARGIN, y, "Event and scale notes")
    page.paragraph(MARGIN, y, "[NOTIFY] start -> POST /api/v1/parcels 201 logger entry -> [NOTIFY] done about two seconds later. The asynchronous notification does not block the booking response.", WIDTH - 2 * MARGIN, 8, 11)
    y += 38
    page.paragraph(MARGIN, y, "Across three instances, process-local node-cache can diverge and EventEmitter work is not shared. Redis provides shared cache state; RabbitMQ or Redis Streams provides shared background jobs. Shared services allow API instances to remain stateless behind a load balancer.", WIDTH - 2 * MARGIN, 8, 11)
    pages.append(page)

    page = Page(5, "Screenshot Evidence and Submission", "Evidence status | Placeholders are intentional; no screenshots were captured")
    page.paragraph(MARGIN, 100, "The following eight empty panels are placeholders, not screenshots. Capture genuine evidence after starting the application and using Postman/Thunder Client, browser DevTools, and MongoDB Compass.", WIDTH - 2 * MARGIN, 9, 13)
    items = [
        "1. MyParcelsPage: cards, coloured badges, and status filter. Sign in with a customer that has parcels.",
        "2. Booking response: Postman POST /api/v1/parcels with a customer token; show 201 and tracking ID.",
        "3. Validation error: invalid weight or non-operational hub; show HTTP 400.",
        "4. Build evidence: run npm run build; show AgentPanel-*.js output.",
        "5. Lazy network: Slow 3G in DevTools; show chunk requested only after /agent opens as an agent.",
        "6. Cache headers: GET /api/v1/hubs twice; show X-Cache MISS then HIT.",
        "7. Notification logs: backend console showing POST 201 before [NOTIFY] done.",
        "8. MongoDB Compass: saved document in swiftparcel.parcels; hide private data.",
    ]
    left = MARGIN
    right = WIDTH / 2 + 5
    box_width = (WIDTH - 2 * MARGIN - 14) / 2
    top = 159
    row_height = 142
    for index, item in enumerate(items):
        col = index % 2
        row = index // 2
        x = left if col == 0 else right
        y = top + row * row_height
        page.box(x, y, box_width, 116, fill=(0.97, 0.97, 0.97), stroke=(0.75, 0.78, 0.83))
        page.text(x + 10, y + 10, "SCREENSHOT NOT CAPTURED", 8, bold=True, color=(0.65, 0.27, 0.20))
        page.paragraph(x + 10, y + 29, item, box_width - 20, 7.5, 10)
    page.text(MARGIN, 742, "Public repository: https://github.com/Nayan0172/itue301-exam-24DCE002-A", 8, color=(0.16, 0.36, 0.75))
    page.text(MARGIN, 760, f"Implementation commit SHA (before this PDF artifact): {commit_sha}", 8)
    page.paragraph(MARGIN, 780, "The commit containing the PDF is the next commit on main; the final repository HEAD SHA is available in GitHub commit history.", WIDTH - 2 * MARGIN, 7, 9)
    pages.append(page)
    return pages


def build_pdf(pages):
    objects = [None, None]
    page_ids = []
    for page in pages:
        page_id = len(objects) + 1
        content_id = page_id + 1
        page_ids.append(page_id)
        stream = ("\n".join(page.commands) + "\n").encode("ascii")
        objects.extend([
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {WIDTH} {HEIGHT}] "
            f"/Resources << /Font << /F1 {len(pages) * 2 + 3} 0 R /F2 {len(pages) * 2 + 4} 0 R >> >> "
            f"/Contents {content_id} 0 R >>".encode("ascii"),
            f"<< /Length {len(stream)} >>\nstream\n".encode("ascii") + stream + b"endstream",
        ])

    objects[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode("ascii")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    output = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{index} 0 obj\n".encode("ascii"))
        output.extend(obj)
        output.extend(b"\nendobj\n")
    xref_offset = len(output)
    output.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    output.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    output.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii")
    )
    OUTPUT.write_bytes(output)


def current_commit():
    git = shutil.which("git") or r"C:\Program Files\Git\cmd\git.exe"
    try:
        return subprocess.check_output([git, "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    except (OSError, subprocess.CalledProcessError):
        return "see repository commit history"


if __name__ == "__main__":
    build_pdf(create_pages(current_commit()))
    print(f"Generated {OUTPUT}")
