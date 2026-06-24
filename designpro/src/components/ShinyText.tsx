import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';

interface ShinyTextProps {
  text: string;
  /** Resting color of the text. Default: #64CEFB (light blue). */
  baseColor?: string;
  /** Color of the moving highlight. Default: #ffffff (white). */
  shineColor?: string;
  /** Full sweep duration in seconds. Default: 3. */
  speed?: number;
  /** Gradient angle in degrees (how slanted the shine is). Default: 100. */
  spread?: number;
  className?: string;
}

/**
 * Animated "shiny" text. A linear-gradient (baseColor → shineColor → baseColor)
 * is clipped to the glyphs (background-clip: text + transparent fill), and
 * framer-motion drives `background-position` so the white highlight sweeps
 * continuously across the text from left to right.
 */
export default function ShinyText({
  text,
  baseColor = '#64CEFB',
  shineColor = '#ffffff',
  speed = 3,
  spread = 100,
  className = '',
}: ShinyTextProps) {
  // base ··· shine ··· base — the narrow white band is the moving highlight.
  const backgroundImage = `linear-gradient(${spread}deg, ${baseColor} 0%, ${baseColor} 40%, ${shineColor} 50%, ${baseColor} 60%, ${baseColor} 100%)`;

  const clipStyle: CSSProperties = {
    backgroundImage,
    backgroundSize: '250% 100%',
    backgroundRepeat: 'no-repeat',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'transparent',
    display: 'inline-block',
  };

  return (
    <motion.span
      aria-label={text}
      className={className}
      style={clipStyle}
      // Sweep the gradient's X position right → left, which makes the white
      // band read as moving left → right across the glyphs, looping forever.
      initial={{ backgroundPositionX: '200%' }}
      animate={{ backgroundPositionX: '-50%' }}
      transition={{
        duration: speed,
        repeat: Infinity,
        ease: 'linear',
      }}
    >
      {text}
    </motion.span>
  );
}
