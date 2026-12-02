import { useNavigate } from 'react-router-dom';
import { items } from '../bank';
import { createSession, defaults } from '../engine/session';
import { modelExam, modelExamShape } from '../engine/spaced';
import { useBank, useNumber } from '../store/context';

const minutes = 40;
export function ModelExam() {
  const { state, set } = useBank();
  const navigate = useNavigate();
  const number = useNumber();
  const total = modelExamShape.reduce((sum, [, n]) => sum + n, 0);
  function start() {
    if (state.session && !window.confirm('هل تبدأ كويز جديد بدل الجلسة الجارية؟')) return;
    const paper = modelExam(items);
    set((s) => ({
      ...s,
      session: createSession(paper, {
        ...defaults(s, [...new Set(paper.map((q) => q.lessonId))]),
        types: [...new Set(paper.map((q) => q.t))],
        mode: 'exam',
        minutes,
        shuffle: false,
        shuffleOptions: false,
      }),
    }));
    navigate('/quiz/run');
  }
  return (
    <section className="card model-exam no-print">
      <div>
        <strong>امتحان تجريبي</strong>
        <small>
          {' '}
          ورقة جديدة كل مرة على شكل Model: <bdi>{number(total)}</bdi> سؤالًا في <bdi>{number(minutes)}</bdi> دقيقة بدون إظهار الإجابات.
        </small>
      </div>
      <button type="button" className="primary" onClick={start}>
        ابدأ الامتحان
      </button>
    </section>
  );
}
