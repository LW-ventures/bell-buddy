/** Words that appear while Bell Buddy says them. Without him they come on their own after a while. */
export default function Spoken({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(' ').map((word, i) => <span key={i}>{i > 0 && ' '}<span className="word" style={{ '--i': from + i } as React.CSSProperties}>{word}</span></span>);
}
