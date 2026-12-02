import { splitBidi } from '../engine/bidi';

export function InlineBidi({ text }: { text: string }) {
  return <>{splitBidi(text).map((run, index) => run.ltr ? <bdi dir="ltr" key={index}>{run.text}</bdi> : run.text)}</>;
}
