import { entityName } from '../i18n';
import { useLanguage } from '../store/context';

/** Lesson / group name: English by default, Arabic only when the student chose «ع» (Arabic only). */
export function LessonName({ of }: { of?: { title: string; titleAr: string } }) {
  const language = useLanguage();
  return <bdi>{entityName(of, language)}</bdi>;
}
