import type { AbstractControl, FormGroupDirective, NgForm } from '@angular/forms';

/**
 * When the invitation email field turns red: after pressing Send, or when
 * something wrong was typed. An empty field that was only left, or emptied
 * after a sent invitation, is not a mistake.
 */
export const inviteEmailErrors = {
  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    return !!control?.invalid && (!!form?.submitted || (control.touched && !!control.value));
  },
};
