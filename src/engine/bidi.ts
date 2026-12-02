const latin = /\p{Script=Latin}/u;

interface Run {
  text: string;
  ltr: boolean;
}

export function splitBidi(text: string): Run[] {
  const opens: number[] = [];
  const groups: { start: number; end: number }[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') opens.push(i);
    if (text[i] === ')') {
      const start = opens.pop();
      if (start !== undefined && latin.test(text.slice(start + 1, i))) groups.push({ start, end: i + 1 });
    }
  }

  const runs: Run[] = [];
  function appendPlain(segment: string) {
    // Keep sentence punctuation out of the isolate, including a period after a run.
    const pattern = /[\p{Script=Latin}\p{Script=Greek}\p{Number}][\p{Script=Latin}\p{Script=Greek}\p{Number}\p{M}]*(?:[ \t.+'’%°−–±×÷=√Σ<>→/\-]*[\p{Script=Latin}\p{Script=Greek}\p{Number}][\p{Script=Latin}\p{Script=Greek}\p{Number}\p{M}]*)*[%°]?/gu;
    let from = 0;
    for (const match of segment.matchAll(pattern)) {
      if (match.index > from) runs.push({ text: segment.slice(from, match.index), ltr: false });
      runs.push({ text: match[0], ltr: true });
      from = match.index + match[0].length;
    }
    if (from < segment.length) runs.push({ text: segment.slice(from), ltr: false });
  }

  let from = 0;
  // An outer group owns any nested groups, so no isolate splits a pair of parentheses.
  for (const { start, end } of groups.sort((a, b) => a.start - b.start)) {
    if (start < from) continue;
    appendPlain(text.slice(from, start));
    runs.push({ text: text.slice(start, end), ltr: true });
    from = end;
  }
  appendPlain(text.slice(from));
  return runs;
}
