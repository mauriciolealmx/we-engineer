---
name: notes
description: Save a note or read saved notes. Use when the user asks to save, remember, or check notes.
---
# Notes
Notes live in notes.md in the current folder, not in this skill's folder.

To save a note, run this command. Replace TEXT with the note:

echo "- TEXT" >> notes.md

To read all notes, run:

cat notes.md

If the file does not exist, there are no notes yet.
