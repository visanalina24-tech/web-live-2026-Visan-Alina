const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trimText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateEnrollment(input) {
  const values = {
    ...input,
    name: trimText(input?.name),
    email: trimText(input?.email),
  };

  const errors = {};

  if (values.name === '') {
    errors.name = 'Enter your name';
  }

  if (!EMAIL_SHAPE.test(values.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (values.track !== 'frontend' && values.track !== 'backend') {
    errors.track = 'Choose a learning track';
  }

  if (values.terms !== true) {
    errors.terms = 'Accept the lab rules';
  }

  return { values, errors };
}

export function handleSubmission(input, ui) {
  const { values, errors } = validateEnrollment(input);

  if (Object.keys(errors).length > 0) {
    ui.setErrors(errors);
    ui.focusSummary();
    return { ok: false, errors };
  }

  ui.setErrors({});
  ui.submit(values);
  return { ok: true, values };
}