"""Automatic Google Drive folder crawler for HIT Haldia PYQ papers."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import html as html_lib
import logging
import re
from typing import Any

import httpx

logger = logging.getLogger(__name__)

HIT_DRIVE_ROOT_FOLDER_ID = "15tYiW7lHaxB9SheapPVHXzjvuvQHVkT5"
SNU_COLLEGE_NAME = "Sister Nivedita University (SNU)"
SNU_NON_ECE_BRANCHES = "CSE, AIML, CS, CSBS, AIDS"
SNU_DRIVE_FOLDERS: list[tuple[str, int]] = [
    ("1QdwQPqKCLMdTiT_iJKJlOXxXE8GP5BGY", 3),  # Sem 3
    ("1jl8b7qtvbMT8jcBDD-oF0EUJ9Kx6b0Sb", 4),  # Sem 4
    ("1d5r5GDTlnnLM6ulljEA7mcU342XooOw-", 5),  # Sem 5
]
_EMBED_URL = "https://drive.google.com/embeddedfolderview?id={folder_id}#list"
_USER_AGENT = "Mozilla/5.0 (compatible; AchievableBot/1.0)"

_ENTRY_RE = re.compile(
    r'href="https://drive\.google\.com/(drive/folders/|file/d/)([^"/?#]+)[^"]*"[^>]*>.*?'
    r'<div class="flip-entry-title">([^<]+)</div>',
    re.DOTALL,
)

_BRANCH_MAP = {
    "AGE": "AGE",
    "AIML": "AIML",
    "AI-ML": "AIML",
    "BT": "BT",
    "CE": "CE",
    "CHE": "CHE",
    "CSBS": "CSBS",
    "CSE": "CSE",
    "CSE-CS": "CSE-CS",
    "CSE(CS)": "CSE-CS",
    "CSE-DS": "CSE-DS",
    "CSE(DS)": "CSE-DS",
    "ECE": "ECE",
    "EE": "EE",
    "EIE": "EIE",
    "AEIE": "EIE",
    "FT": "FT",
    "IT": "IT",
    "ME": "ME",
    "PE": "PE",
    "M.TECH": "M.Tech",
    "M. TECH": "M.Tech",
    "MTECH": "M.Tech",
    "MBA": "MBA",
    "MCA": "MCA",
}

_SEM_RE = re.compile(r"\b([1-8])(?:st|nd|rd|th)?\s*sem", re.IGNORECASE)
_CODE_RE = re.compile(
    r"(?:^|[-_\s])((?:OE|PE|ES|BS|HS|PC|MC|HM|PW|PROJ)[-_]?[A-Z]{1,4}\d{3}[A-Z]?|(?!SEM[-_\s]?\d)[A-Z]{2,4}[-_]?\d{3}[A-Z]?)",
    re.IGNORECASE,
)
_YEAR_RE = re.compile(r"(20\d{2}\s*[-–]\s*\d{2,4})")
_SNU_QUESTION_DIR_RE = re.compile(r"\b(?:pyqs?|qp|question\s*papers?)\b", re.IGNORECASE)
_SNU_QUESTION_FILE_RE = re.compile(
    r"\b(?:pyqs?|qp|end\s*sem|mid\s*sem|question\s*paper)\b",
    re.IGNORECASE,
)
_SNU_SKIP_FILE_RE = re.compile(
    r"(?:\.ds_store$|notes?\b|assignment|syllabus|study\s*material|study\s*plan|lecture)",
    re.IGNORECASE,
)
_SNU_SUBJECT_CODE_RE = re.compile(
    r"\b(DBMS|OS|DSA|COA|CN|DSP|ML|SE|FLAT|AUTOMATA|DESIGN\s*THINKING)\b",
    re.IGNORECASE,
)


def _infer_years(path_parts: list[str]) -> str:
    for part in path_parts:
        m = _YEAR_RE.search(part)
        if m:
            return re.sub(r"\s*[-–]\s*", "-", m.group(1).strip())
    return "2025-26"


def _infer_semester(path_parts: list[str], filename: str) -> int:
    for part in [*path_parts, filename]:
        m = _SEM_RE.search(part)
        if m:
            return int(m.group(1))
    digit_m = re.search(r"[A-Z]{2,4}[-_]?([1-8])0\d", filename, re.IGNORECASE)
    if digit_m:
        return int(digit_m.group(1))
    if any("ODD" in p.upper() for p in path_parts):
        return 5
    if any("EVEN" in p.upper() for p in path_parts):
        return 6
    return 5


def _infer_branch(path_parts: list[str], filename: str) -> str:
    for part in reversed(path_parts):
        key = part.strip().upper()
        if key in _BRANCH_MAP:
            return _BRANCH_MAP[key]
        for token, mapped in _BRANCH_MAP.items():
            if re.search(rf"\b{re.escape(token)}\b", key):
                return mapped
    upper_name = filename.upper()
    for token, mapped in _BRANCH_MAP.items():
        if re.search(rf"\b{re.escape(token)}\b", upper_name):
            return mapped
    return "Common"


def _infer_code(subject: str, semester: int) -> str:
    m = _CODE_RE.search(subject)
    if m:
        return m.group(1).upper().replace("_", "-")
    return f"HIT-SEM{semester}"


async def _fetch_folder_entries(
    client: httpx.AsyncClient,
    sem: asyncio.Semaphore,
    folder_id: str,
) -> tuple[list[tuple[str, str]], list[tuple[str, str]]]:
    url = _EMBED_URL.format(folder_id=folder_id)
    async with sem:
        try:
            resp = await client.get(url)
            if resp.status_code != 200:
                return [], []
            html = resp.text
        except Exception as exc:
            logger.debug("Drive folder fetch failed for %s: %s", folder_id, exc)
            return [], []

    folders: list[tuple[str, str]] = []
    files: list[tuple[str, str]] = []
    for kind, item_id, raw_title in _ENTRY_RE.findall(html):
        title = html_lib.unescape(raw_title).strip()
        if kind == "drive/folders/":
            folders.append((item_id, title))
        else:
            files.append((item_id, title))
    return folders, files


async def crawl_hit_drive_papers(
    root_folder_id: str = HIT_DRIVE_ROOT_FOLDER_ID,
    max_concurrency: int = 10,
) -> list[dict[str, Any]]:
    """Crawl the public HIT Google Drive folder tree and return normalized PYQ dicts."""
    sem = asyncio.Semaphore(max_concurrency)
    papers: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    async with httpx.AsyncClient(
        timeout=12.0,
        follow_redirects=True,
        headers={"User-Agent": _USER_AGENT},
    ) as client:
        async def walk(folder_id: str, path_parts: list[str], depth: int) -> None:
            if depth > 7:
                return
            folders, files = await _fetch_folder_entries(client, sem, folder_id)
            for file_id, filename in files:
                if file_id in seen_ids:
                    continue
                seen_ids.add(file_id)
                subject = re.sub(r"\.pdf$", "", filename, flags=re.IGNORECASE).strip()
                if not subject:
                    continue
                years = _infer_years(path_parts)
                semester = _infer_semester(path_parts, subject)
                branch = _infer_branch(path_parts, subject)
                code = _infer_code(subject, semester)
                papers.append(
                    {
                        "id": f"hit-drive-{file_id}",
                        "code": code,
                        "subject": subject[:160],
                        "branch": branch,
                        "semester": semester,
                        "years": years,
                        "url": f"https://drive.google.com/file/d/{file_id}/preview",
                        "college": "HIT Haldia",
                        "updated_at": today,
                    }
                )
            if folders:
                await asyncio.gather(
                    *(walk(sub_id, [*path_parts, sub_name], depth + 1) for sub_id, sub_name in folders)
                )

        await walk(root_folder_id, [], 0)

    return papers


def _is_snu_question_file(path_parts: list[str], filename: str) -> bool:
    if filename.strip().startswith(".") or filename.lower() == ".ds_store":
        return False
    in_pyq_dir = any(_SNU_QUESTION_DIR_RE.search(part) for part in path_parts)
    if in_pyq_dir:
        return not bool(re.search(r"\b(?:assignment|syllabus)\b", filename, re.IGNORECASE))
    if _SNU_SKIP_FILE_RE.search(filename):
        return False
    return bool(_SNU_QUESTION_FILE_RE.search(filename))


def _infer_snu_code(path_parts: list[str], subject: str, semester: int) -> str:
    m = _CODE_RE.search(subject)
    if m:
        return m.group(1).upper().replace("_", "-")
    for text in [subject, *reversed(path_parts)]:
        sm = _SNU_SUBJECT_CODE_RE.search(text)
        if sm:
            return re.sub(r"\s+", "-", sm.group(1).upper())
    return f"SNU-SEM{semester}"


async def crawl_snu_drive_papers(
    folders: list[tuple[str, int]] | None = None,
    max_concurrency: int = 10,
) -> list[dict[str, Any]]:
    """Crawl SNU Google Drive folders and return only question papers (ignoring notes/assignments)."""
    target_folders = folders if folders is not None else SNU_DRIVE_FOLDERS
    sem = asyncio.Semaphore(max_concurrency)
    papers: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    async with httpx.AsyncClient(
        timeout=12.0,
        follow_redirects=True,
        headers={"User-Agent": _USER_AGENT},
    ) as client:
        async def walk(folder_id: str, fixed_sem: int, path_parts: list[str], depth: int) -> None:
            if depth > 6:
                return
            subfolders, files = await _fetch_folder_entries(client, sem, folder_id)
            for file_id, filename in files:
                if file_id in seen_ids or not _is_snu_question_file(path_parts, filename):
                    continue
                seen_ids.add(file_id)
                subject = re.sub(r"\.(pdf|docx?|pptx?)$", "", filename, flags=re.IGNORECASE).strip()
                if not subject:
                    continue
                years = _infer_years([*path_parts, subject])
                if years == "2025-26" and not any("2025" in p for p in [*path_parts, subject]):
                    years = "2024-25"
                branch = _infer_branch(path_parts, subject)
                if branch != "ECE":
                    branch = SNU_NON_ECE_BRANCHES
                code = _infer_snu_code(path_parts, subject, fixed_sem)
                papers.append(
                    {
                        "id": f"snu-drive-{file_id}",
                        "code": code,
                        "subject": subject[:160],
                        "branch": branch,
                        "semester": fixed_sem,
                        "years": years,
                        "url": f"https://drive.google.com/file/d/{file_id}/preview",
                        "college": SNU_COLLEGE_NAME,
                        "updated_at": today,
                    }
                )
            if subfolders:
                await asyncio.gather(
                    *(walk(sub_id, fixed_sem, [*path_parts, sub_name], depth + 1) for sub_id, sub_name in subfolders)
                )

        await asyncio.gather(*(walk(fid, sem_num, [], 0) for fid, sem_num in target_folders))

    return papers


_DRIVE_SYNC_TTL_SECONDS = 900.0  # 15 minutes
_drive_sync_lock = asyncio.Lock()
_last_drive_sync_ts = 0.0
_bg_sync_task: asyncio.Task | None = None


async def sync_drive_pyqs(
    get_connection_fn,
    submitted_by: str = "drive-sync",
    force: bool = False,
) -> dict[str, Any]:
    """Crawl the HIT Google Drive folder and insert any new papers into the pyqs table."""
    global _last_drive_sync_ts
    now = asyncio.get_running_loop().time()
    if not force and _last_drive_sync_ts > 0 and (now - _last_drive_sync_ts) < _DRIVE_SYNC_TTL_SECONDS:
        return {"skipped": True, "added": 0, "total_found": 0}

    async with _drive_sync_lock:
        now = asyncio.get_running_loop().time()
        if not force and _last_drive_sync_ts > 0 and (now - _last_drive_sync_ts) < _DRIVE_SYNC_TTL_SECONDS:
            return {"skipped": True, "added": 0, "total_found": 0}

        hit_papers, snu_papers = await asyncio.gather(
            crawl_hit_drive_papers(),
            crawl_snu_drive_papers(),
        )
        papers = [*hit_papers, *snu_papers]
        if not papers:
            return {"skipped": False, "added": 0, "total_found": 0}

        with get_connection_fn() as conn:
            existing_rows = conn.execute("SELECT id, url, branch FROM pyqs").fetchall()
            existing_ids = {r["id"] for r in existing_rows}
            existing_urls = {r["url"] for r in existing_rows}
            existing_branch_by_id = {r["id"]: r["branch"] for r in existing_rows}
            new_papers = [
                p for p in papers
                if p["id"] not in existing_ids and p["url"] not in existing_urls
            ]
            snu_branch_updates = [
                (p["branch"], p["id"])
                for p in papers
                if p["id"].startswith("snu-drive-")
                and p["id"] in existing_branch_by_id
                and existing_branch_by_id[p["id"]] != p["branch"]
            ]
            if snu_branch_updates:
                conn.executemany(
                    "UPDATE pyqs SET branch = ? WHERE id = ?",
                    snu_branch_updates,
                )
            if new_papers:
                conn.executemany(
                    """
                    INSERT INTO pyqs (id, code, subject, branch, semester, years, url, college, status, submitted_by, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?, ?)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    [
                        (
                            p["id"],
                            p["code"],
                            p["subject"],
                            p["branch"],
                            p["semester"],
                            p["years"],
                            p["url"],
                            p["college"],
                            submitted_by,
                            p["updated_at"],
                        )
                        for p in new_papers
                    ],
                )

        _last_drive_sync_ts = asyncio.get_running_loop().time()
        if new_papers:
            logger.info("Drive PYQ sync added %d new paper(s) (total %d in Drive)", len(new_papers), len(papers))
        return {"skipped": False, "added": len(new_papers), "total_found": len(papers)}


def trigger_background_drive_sync(get_connection_fn) -> None:
    """Schedule a non-blocking Drive sync if the TTL has expired and no sync is running."""
    global _bg_sync_task
    now = asyncio.get_running_loop().time()
    if _last_drive_sync_ts > 0 and (now - _last_drive_sync_ts) < _DRIVE_SYNC_TTL_SECONDS:
        return
    if _bg_sync_task is not None and not _bg_sync_task.done():
        return
    _bg_sync_task = asyncio.create_task(sync_drive_pyqs(get_connection_fn))

