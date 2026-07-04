const WorkflowConfigLinter = require('../../../src/validators/WorkflowConfigLinter');

describe('WorkflowConfigLinter', () => {
  it('should pass a valid config', () => {
    const config = {
      name: 'test',
      endpoint: '/test',
      method: 'POST',
      version: 'v1',
      isActive: true,
      validation: { field: { type: 'string', required: true } },
      steps: [
        { name: 'step1', type: 'LOG', message: 'test' }
      ],
      response: { msg: '{{steps.step1.logged}}' }
    };

    const issues = WorkflowConfigLinter.lint(config);
    expect(issues).toEqual([]);
    expect(() => WorkflowConfigLinter.validateThrows(config)).not.toThrow();
  });

  it('should flag schema errors (missing fields)', () => {
    const config = { name: 'test' };
    const issues = WorkflowConfigLinter.lint(config);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].message).toMatch(/must have required property/);
  });

  it('should flag referential errors in MERGE', () => {
    const config = {
      name: 'test',
      endpoint: '/test',
      method: 'POST',
      version: 'v1',
      isActive: true,
      steps: [
        { name: 'step1', type: 'LOG' },
        { name: 'step2', type: 'MERGE', sources: ['step1', 'missingStep'] }
      ],
      response: {}
    };

    const issues = WorkflowConfigLinter.lint(config);
    expect(issues.length).toBe(1);
    expect(issues[0].message).toContain("MERGE step 'step2' references unknown step 'missingStep'");
  });

  it('should flag referential errors in response', () => {
    const config = {
      name: 'test',
      endpoint: '/test',
      method: 'POST',
      version: 'v1',
      isActive: true,
      steps: [
        { name: 'step1', type: 'LOG' }
      ],
      response: { data: '{{steps.missingStep.val}}' }
    };

    const issues = WorkflowConfigLinter.lint(config);
    expect(issues.length).toBe(1);
    expect(issues[0].message).toContain("Response block references unknown step 'missingStep'");
  });
});
