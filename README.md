# MemeBoard

A modern, visually stunning meme soundboard built with React, TypeScript, and Tailwind CSS.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed

### Installation & Running

```bash
# Navigate to project directory
cd /Users/keshavmakkad/.gemini/antigravity/scratch/memeboard

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at **http://localhost:5173/**

## 📦 Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS v4** - Styling

## ✨ Features

- 🎨 Modern dark theme with vibrant gradients
- 🔊 9 pre-loaded meme sounds
- ⚡ Instant audio playback
- 📱 Fully responsive design
- ✨ Smooth animations and hover effects
- 🎭 Visual feedback during playback

## 🎵 Adding Custom Sounds

Edit the `sounds` array in `src/components/Soundboard.tsx`:

```typescript
const sounds: Sound[] = [
  { 
    id: 1, 
    name: 'Your Sound', 
    emoji: '🎵', 
    url: 'https://example.com/sound.mp3'
  },
  // Add more sounds...
];
```

## 📁 Project Structure

```
src/
├── components/
│   ├── Soundboard.tsx      # Main component
│   └── SoundButton.tsx     # Button component
├── types.ts                # TypeScript types
├── App.tsx                 # Root component
└── index.css              # Global styles
```

## 🎨 Customization

### Colors
Edit `tailwind.config.js` to customize the color palette.

### Gradients
Modify the `gradients` array in `src/components/Soundboard.tsx`.

### Animations
Adjust animation timings in `tailwind.config.js` under `theme.extend.animation`.

## 📝 License

This is a Proof of Concept project. Feel free to use and modify as needed.

## 🙏 Acknowledgments

- Audio files sourced from MyInstants.com
- Built with React + Vite + TypeScript + Tailwind CSS
