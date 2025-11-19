
import type { SubjectGrade } from '../types';

// --- Icons ---

export const getSubjectIcon = (subject: string): string => {
    const lowerCaseSubject = subject.toLowerCase();
    if (lowerCaseSubject.includes('физическая культура') || lowerCaseSubject.includes('спорт')) return 'ph-person-simple-run';
    if (lowerCaseSubject.includes('анатомия')) return 'ph-skull';
    if (lowerCaseSubject.includes('философия')) return 'ph-lightbulb';
    if (lowerCaseSubject.includes('физиология') || lowerCaseSubject.includes('нормальная')) return 'ph-pulse';
    if (lowerCaseSubject.includes('иммунология')) return 'ph-virus';
    if (lowerCaseSubject.includes('биохимия')) return 'ph-flask';
    if (lowerCaseSubject.includes('гистология')) return 'ph-microscope';
    if (lowerCaseSubject.includes('безопасность') || lowerCaseSubject.includes('бжд')) return 'ph-first-aid-kit';
    if (lowerCaseSubject.includes('сестринское дело') || lowerCaseSubject.includes('уход')) return 'ph-bandaids';
    if (lowerCaseSubject.includes('коммуникативный') || lowerCaseSubject.includes('тренинг')) return 'ph-chat-circle-text';
    if (lowerCaseSubject.includes('биоэтика')) return 'ph-hand-heart';
    if (lowerCaseSubject.includes('история')) return 'ph-hourglass';
    if (lowerCaseSubject.includes('латынь') || lowerCaseSubject.includes('латинский')) return 'ph-scroll';
    return 'ph-book-bookmark'; 
};

// --- Formatting & Colors ---

export const getPluralForm = (number: number, one: string, two: string, five: string): string => {
    let n = Math.abs(number);
    n %= 100;
    if (n >= 5 && n <= 20) {
        return five;
    }
    n %= 10;
    if (n === 1) {
        return one;
    }
    if (n >= 2 && n <= 4) {
        return two;
    }
    return five;
};

export const formatScore = (score: SubjectGrade['score']): string => {
    if (score === 'н') return 'Н';
    if (score === 'б') return 'Б';
    if (score === 'зачет') return 'З';
    if (score === null) return '';
    return score.toString();
};

export const getAvgGradeColor = (score: number | null): string => {
    // Used in Dashboard and Subject Cards for text color logic
    if (score === null) return 'text-gray-500 dark:text-gray-400';
    if (score >= 86) return 'text-green-500 dark:text-green-400';
    if (score >= 71) return 'text-yellow-500 dark:text-yellow-400';
    if (score >= 56) return 'text-orange-500 dark:text-orange-400';
    return 'text-red-500 dark:text-red-400';
};

export const getAvgGradeBadgeClass = (score: number | null): string => {
    // Used for Badge Backgrounds
    const baseStyle = 'shadow-sm border';
    if (score === null) return `${baseStyle} bg-white text-gray-500 border-gray-200 dark:bg-dark-secondary dark:text-gray-400 dark:border-gray-700`;
    if (score >= 86) return `${baseStyle} bg-white text-green-700 border-green-200 dark:bg-dark-secondary dark:text-green-400 dark:border-green-900/80`;
    if (score >= 71) return `${baseStyle} bg-white text-yellow-700 border-yellow-200 dark:bg-dark-secondary dark:text-yellow-400 dark:border-yellow-900/80`;
    if (score >= 56) return `${baseStyle} bg-white text-orange-700 border-orange-200 dark:bg-dark-secondary dark:text-orange-400 dark:border-orange-900/80`;
    return `${baseStyle} bg-white text-red-700 border-red-200 dark:bg-dark-secondary dark:text-red-500 dark:border-red-900/80`;
};

export const getScorePillColor = (score: SubjectGrade['score']): string => {
    const baseStyle = 'shadow-sm border bg-white dark:bg-dark-secondary';

    if (score === 'н') return `${baseStyle} text-gray-600 border-gray-200 dark:text-slate-300 dark:border-slate-700`;
    if (score === 'б') return `${baseStyle} text-green-700 border-green-200 dark:text-green-300 dark:border-green-900/50`;
    if (score === 'зачет') return `${baseStyle} text-blue-700 border-blue-200 dark:text-blue-300 dark:border-blue-900/50`;
    if (typeof score === 'number') {
        if (score >= 86) return `${baseStyle} text-green-700 border-green-200 dark:text-green-300 dark:border-green-900/50`;
        if (score >= 71) return `${baseStyle} text-yellow-700 border-yellow-200 dark:text-yellow-300 dark:border-yellow-900/50`;
        if (score >= 56) return `${baseStyle} text-orange-700 border-orange-200 dark:text-orange-300 dark:border-orange-900/50`;
        return `${baseStyle} text-red-700 border-red-200 dark:text-red-300 dark:border-red-900/50`;
    }
    return `${baseStyle} text-text-primary border-border-color dark:text-dark-text-primary dark:border-dark-border-color`;
};
