# Collaborative Real-Time Whiteboard

A shared online whiteboard — open a room, share the link, and everyone in it can
draw, write, and chat together at the same time, with everything updating live
on every screen.

## What it does

- **Draw together in real time.** Anything one person draws shows up instantly
  for everyone else in the room — no refreshing needed.
- **Multiple drawing tools.** Pen, eraser, straight lines, rectangles, ellipses,
  triangles, arrows, and click-to-type text on the canvas.
- **Undo / redo / clear.** Mistakes can be undone (or redone), or the whole
  board can be wiped for everyone at once.
- **Everything is saved.** If someone joins a room later, they see the full
  history of what's already been drawn — nothing is lost when people leave.
- **Built-in chat.** A slide-out chat panel lets people in the room talk to
  each other alongside the drawing.
- **See who's online.** A live list shows everyone currently in the room by
  name and color.
- **Live cursors.** Everyone can see each other's cursor moving around the
  board in real time, labeled with their name.
- **Custom identity.** Each person can set their own display name and pick a
  color, which shows up consistently in chat, presence, and their cursor.
- **Works on phone and desktop**, including touch drawing on mobile.
- **Clean, modern interface** with a floating toolbar, smooth animations, and
  a polished look inspired by Apple's design style.

## How it's built

- **Next.js (React)** — powers the web app itself: the pages, the toolbar,
  the canvas, chat panel, and all the interactive pieces.
- **Supabase** — handles the "real-time" and "shared" part of the app:
  - Its **Realtime** feature instantly streams every stroke, cursor movement,
    and chat message to everyone else in the room as it happens.
  - Its **database (Postgres)** permanently stores finished drawings and chat
    messages, so the board and chat history are still there when someone
    joins later or refreshes the page.
- **Vercel** — hosts the finished app so it's live on the internet at a
  shareable link.

In short: Next.js builds the experience you see and interact with, and
Supabase is what makes it "live" and shared between everyone in the room.

## Ideas for later

- Requiring people to sign in before joining a room
- A true eraser that removes strokes instead of just painting over them
- Exporting a board as an image file
