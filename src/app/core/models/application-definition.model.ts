import { Permission } from "./permission.model";
import {
  OrganizationOnboardingStep,
} from './organization-onboarding.model';

export type ApplicationCategory =
  | 'platform'
  | 'content'
  | 'community'
  | 'learning'
  | 'workforce'
  | 'business'
  | 'security'
  | 'utility';

export type ApplicationAvailability =
  | 'available'
  | 'coming_soon'
  | 'internal'
  | 'deprecated';

export type ApplicationProvisioningStrategy =
  | 'none'
  | 'default'
  | 'custom';

export interface ApplicationDefinition {
  /**
   * Stable application identifier.
   *
   * Examples:
   * - community
   * - test-center
   * - cyber-range
   */
  id: string;

  /**
   * Stable application key used throughout Zebron.
   */
  key: string;

  /**
   * Display name.
   */
  name: string;

  /**
   * Application description.
   */
  description: string;

  /**
   * Administrative category.
   */
  category: ApplicationCategory;

  /**
   * Application icon.
   */
  icon?: string;

  /**
   * Primary application route.
   */
  route: string;

  /**
   * While `enabled` is false, Zebron's platform administrators can still open
   * the application to evaluate it; nobody else sees it.
   */
  adminPreview?: boolean;

  /**
   * Whether the application is currently available
   * in the platform catalog.
   */
  availability: ApplicationAvailability;

  /**
   * Whether the application requires an organization
   * context to operate.
   */
  requiresOrganization: boolean;

  /**
   * Whether an organization must request approval
   * before the application can be activated.
   */
  requiresApproval: boolean;

  /**
   * Whether the application can be automatically
   * provisioned after activation.
   */
  autoProvision: boolean;

  /**
   * Provisioning implementation.
   */
  provisioningStrategy: ApplicationProvisioningStrategy;

  /**
   * Parent application this one is a capability of, if any.
   *
   * Example: Courses and Test Center are capabilities of Learning.
   * A parent has no entitlement of its own: it counts as active while
   * any of its capabilities is active.
   */
  parent?: string;

  /**
   * Other Zebron applications required by this application.
   */
  dependencies: string[];

  /**
   * Permissions used by the application.
   */
  permissions: Permission[];

  /**
   * Optional feature keys associated with the application.
   */
  features: string[];

  /**
   * Implementation manifest key.
   *
   * This connects the application catalog to the
   * existing implementation/readiness architecture.
   */
  implementationKey?: string;

  onboarding?: {
  steps: readonly ApplicationOnboardingStepDefinition[];
};

  /**
   * Current application definition version.
   */
  version: number;

  /**
   * Whether this definition is enabled.
   */
  enabled: boolean;
}

export interface ApplicationOnboardingStepDefinition {
  key: OrganizationOnboardingStep;

  label: string;

  description: string;

  icon: string;

  order: number;

  route?: string;
}