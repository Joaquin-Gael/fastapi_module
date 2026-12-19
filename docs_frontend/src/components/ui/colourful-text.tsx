import React from 'react';
import { motion } from 'motion/react';

const PALETTE = [
  '#d6e681', // lime
  '#ed254e', // red
  '#f18f01', // orange
  '#009688', // fastapi teal
  '#8ecae6', // sky
  '#ffb703', // amber
  '#c77dff', // violet
  '#06d6a0', // mint
  '#ef476f', // pink
  '#4cc9f0', // cyan
];

export default function ColourfulText({ text }: { text: string }) {
  const [currentColors, setCurrentColors] = React.useState(PALETTE);
  const [count, setCount] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      const shuffled = [...PALETTE].sort(() => Math.random() - 0.5);
      setCurrentColors(shuffled);
      setCount((prev) => prev + 1);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return text.split('').map((char, index) => (
    <motion.span
      key={`${char}-${count}-${index}`}
      initial={{ y: 0 }}
      animate={{
        color: currentColors[index % currentColors.length],
        y: [0, -3, 0],
        scale: [1, 1.01, 1],
        filter: ['blur(0px)', 'blur(5px)', 'blur(0px)'],
        opacity: [1, 0.8, 1],
      }}
      transition={{ duration: 0.5, delay: index * 0.05 }}
      className="inline-block whitespace-pre font-sans tracking-tight"
    >
      {char}
    </motion.span>
  ));
}
