/**
 * Input Validation Utilities
 * 
 * Provides validation functions for all user inputs across the application.
 * Ensures data integrity and provides user-friendly error messages.
 */

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validate Task Input
 * 
 * Validates task creation/update data
 */
export function validateTask(data: {
  title?: string;
  description?: string;
  estimatedTime?: number;
  deadline?: number;
  difficulty?: number;
}): ValidationResult {
  const errors: ValidationError[] = [];

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.push({ field: 'title', message: 'Task title is required' });
  } else if (data.title.length > 200) {
    errors.push({ field: 'title', message: 'Task title must be less than 200 characters' });
  }

  // Description validation (optional but has max length)
  if (data.description && data.description.length > 1000) {
    errors.push({ field: 'description', message: 'Description must be less than 1000 characters' });
  }

  // Estimated time validation
  if (data.estimatedTime !== undefined) {
    if (typeof data.estimatedTime !== 'number' || data.estimatedTime < 1) {
      errors.push({ field: 'estimatedTime', message: 'Estimated time must be at least 1 minute' });
    } else if (data.estimatedTime > 480) {
      errors.push({ field: 'estimatedTime', message: 'Estimated time must be less than 8 hours (480 minutes)' });
    }
  }

  // Deadline validation
  if (data.deadline !== undefined) {
    if (typeof data.deadline !== 'number' || data.deadline < Date.now()) {
      errors.push({ field: 'deadline', message: 'Deadline must be in the future' });
    }
  }

  // Difficulty validation
  if (data.difficulty !== undefined) {
    if (![1, 2, 3, 4, 5].includes(data.difficulty)) {
      errors.push({ field: 'difficulty', message: 'Difficulty must be between 1 and 5' });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate Note Input
 * 
 * Validates note creation/update data
 */
export function validateNote(data: {
  title?: string;
  content?: string;
  tags?: string[];
}): ValidationResult {
  const errors: ValidationError[] = [];

  // Title validation
  if (!data.title || data.title.trim().length === 0) {
    errors.push({ field: 'title', message: 'Note title is required' });
  } else if (data.title.length > 200) {
    errors.push({ field: 'title', message: 'Note title must be less than 200 characters' });
  }

  // Content validation
  if (!data.content || data.content.trim().length === 0) {
    errors.push({ field: 'content', message: 'Note content is required' });
  } else if (data.content.length > 10000) {
    errors.push({ field: 'content', message: 'Note content must be less than 10,000 characters' });
  }

  // Tags validation
  if (data.tags) {
    if (!Array.isArray(data.tags)) {
      errors.push({ field: 'tags', message: 'Tags must be an array' });
    } else if (data.tags.length > 10) {
      errors.push({ field: 'tags', message: 'Maximum 10 tags allowed' });
    } else {
      data.tags.forEach((tag, index) => {
        if (typeof tag !== 'string' || tag.length > 50) {
          errors.push({ field: `tags[${index}]`, message: 'Each tag must be a string less than 50 characters' });
        }
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate Subject Input
 * 
 * Validates subject/attendance data
 */
export function validateSubject(data: {
  name?: string;
  totalClasses?: number;
  presentClasses?: number;
}): ValidationResult {
  const errors: ValidationError[] = [];

  // Name validation
  if (!data.name || data.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Subject name is required' });
  } else if (data.name.length > 100) {
    errors.push({ field: 'name', message: 'Subject name must be less than 100 characters' });
  }

  // Total classes validation
  if (data.totalClasses !== undefined) {
    if (typeof data.totalClasses !== 'number' || data.totalClasses < 1) {
      errors.push({ field: 'totalClasses', message: 'Total classes must be at least 1' });
    } else if (data.totalClasses > 500) {
      errors.push({ field: 'totalClasses', message: 'Total classes must be less than 500' });
    }
  }

  // Present classes validation
  if (data.presentClasses !== undefined) {
    if (typeof data.presentClasses !== 'number' || data.presentClasses < 0) {
      errors.push({ field: 'presentClasses', message: 'Present classes cannot be negative' });
    } else if (data.totalClasses !== undefined && data.presentClasses > data.totalClasses) {
      errors.push({ field: 'presentClasses', message: 'Present classes cannot exceed total classes' });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate Exam Input
 * 
 * Validates exam creation/update data
 */
export function validateExam(data: {
  name?: string;
  date?: number;
  syllabusUnits?: string[];
}): ValidationResult {
  const errors: ValidationError[] = [];

  // Name validation
  if (!data.name || data.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Exam name is required' });
  } else if (data.name.length > 200) {
    errors.push({ field: 'name', message: 'Exam name must be less than 200 characters' });
  }

  // Date validation
  if (data.date !== undefined) {
    if (typeof data.date !== 'number' || data.date < Date.now()) {
      errors.push({ field: 'date', message: 'Exam date must be in the future' });
    }
  }

  // Syllabus units validation
  if (data.syllabusUnits) {
    if (!Array.isArray(data.syllabusUnits)) {
      errors.push({ field: 'syllabusUnits', message: 'Syllabus units must be an array' });
    } else if (data.syllabusUnits.length > 100) {
      errors.push({ field: 'syllabusUnits', message: 'Maximum 100 syllabus units allowed' });
    } else {
      data.syllabusUnits.forEach((unit, index) => {
        if (typeof unit !== 'string' || unit.length > 200) {
          errors.push({ field: `syllabusUnits[${index}]`, message: 'Each unit must be a string less than 200 characters' });
        }
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate Diary Entry Input
 * 
 * Validates diary entry data
 */
export function validateDiaryEntry(data: {
  content?: string;
  tags?: string[];
}): ValidationResult {
  const errors: ValidationError[] = [];

  // Content validation
  if (!data.content || data.content.trim().length === 0) {
    errors.push({ field: 'content', message: 'Diary entry content is required' });
  } else if (data.content.length > 5000) {
    errors.push({ field: 'content', message: 'Diary entry must be less than 5,000 characters' });
  }

  // Tags validation
  if (data.tags) {
    if (!Array.isArray(data.tags)) {
      errors.push({ field: 'tags', message: 'Tags must be an array' });
    } else if (data.tags.length > 10) {
      errors.push({ field: 'tags', message: 'Maximum 10 tags allowed' });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize Text Input
 * 
 * Removes potentially harmful content and normalizes text
 */
export function sanitizeText(text: string, maxLength?: number): string {
  if (!text) return '';

  // Remove HTML tags
  let sanitized = text.replace(/<[^>]*>/g, '');

  // Trim whitespace
  sanitized = sanitized.trim();

  // Limit length if specified
  if (maxLength && sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  return sanitized;
}

/**
 * Validate Email
 * 
 * Basic email validation
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Format Validation Errors
 * 
 * Converts validation errors to user-friendly message
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  if (errors.length === 0) return '';
  if (errors.length === 1) return errors[0].message;
  return errors.map(e => `• ${e.message}`).join('\n');
}
