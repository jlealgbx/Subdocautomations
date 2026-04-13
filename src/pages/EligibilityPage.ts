import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * EligibilityPage - Handles all eligibility/certification question pages:
 *
 * INDIVIDUAL:
 * - Investor Eligibility (5 Accredited + 2 Qualified Purchaser questions)
 *
 * ENTITY (separate pages for each):
 * - Entity Certifications (12 Yes/No questions)
 * - Eligibility - Accredited Investor (15 Yes/No questions)
 * - Eligibility - Qualified Purchaser (5 Yes/No questions)
 *
 * All questions are Yes/No radio buttons. This page object uses a
 * generic approach to handle any number of Yes/No questions on a page.
 */
export class EligibilityPage extends BasePage {
  async verifyPage(expectedTitle: string): Promise<void> {
    await this.verifyPageTitle(expectedTitle);
  }

  /**
   * Answer all Yes/No questions on the page with a single value.
   * Useful for bulk "answer all No" or "answer all Yes" scenarios.
   */
  async answerAllQuestions(answer: 'Yes' | 'No'): Promise<void> {
    // Find all radio groups on the page
    const radioGroups = this.page.getByRole('radiogroup');
    const count = await radioGroups.count();

    // Click the specified answer in each radio group
    for (let i = 0; i < count; i++) {
      const group = radioGroups.nth(i);
      const radio = group.getByRole('radio', { name: answer });
      if (await radio.isVisible().catch(() => false)) {
        await radio.click();
      }
    }

    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Answer a specific question by matching partial text.
   * Finds the question containing the text, then selects the Yes/No radio.
   */
  async answerQuestion(questionTextFragment: string, answer: 'Yes' | 'No'): Promise<void> {
    const escaped = questionTextFragment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const group = this.page.getByRole('radiogroup', {
      name: new RegExp(escaped, 'i'),
    });
    await group.getByRole('radio', { name: answer }).click({ force: true });
    await this.page.waitForLoadState('networkidle');
  }

  /** Count the number of Yes/No question groups on the page */
  async getQuestionCount(): Promise<number> {
    // Each question has a pair of Yes/No radios
    const yesRadios = this.page.locator('input[type="radio"][value="Yes"], input[type="radio"]');
    const count = await yesRadios.count();
    return Math.floor(count / 2); // Approximate: each question has 2 radios
  }

  /** Verify that answering "Yes" to a specific question triggers a note/warning */
  async verifyConditionalNote(questionText: string, expectedNoteText: string): Promise<void> {
    await this.answerQuestion(questionText, 'Yes');
    await expect(this.page.getByText(expectedNoteText)).toBeVisible();
  }

  /**
   * Set specific answers for Individual Investor Eligibility.
   * Accredited Investor (5 questions) + Qualified Purchaser (2 questions)
   */
  async fillIndividualEligibility(answers: {
    incomeOver200k: boolean;
    netWorthOver1M: boolean;
    isDirector: boolean;
    isEmployee: boolean;
    hasFINRA: boolean;
    crdNumber?: string;
    investments5M: boolean;
    trustGrantor5M: boolean;
  }): Promise<void> {
    // Accredited Investor section
    await this.answerQuestion('$200,000', answers.incomeOver200k ? 'Yes' : 'No');
    await this.answerQuestion('Net Worth', answers.netWorthOver1M ? 'Yes' : 'No');
    await this.answerQuestion('director, executive officer', answers.isDirector ? 'Yes' : 'No');
    await this.answerQuestion('employee of', answers.isEmployee ? 'Yes' : 'No');
    await this.answerQuestion('Series 7, 65, or 82', answers.hasFINRA ? 'Yes' : 'No');

    // FINRA = Yes reveals required CRD number field
    if (answers.hasFINRA) {
      const crdInput = this.page.getByRole('textbox', { name: /CRD/i });
      await crdInput.fill(answers.crdNumber ?? '1234567');
    }

    // Qualified Purchaser section
    await this.answerQuestion('$5,000,000 in investments', answers.investments5M ? 'Yes' : 'No');
    await this.answerQuestion('revocable trust', answers.trustGrantor5M ? 'Yes' : 'No');
  }
}
