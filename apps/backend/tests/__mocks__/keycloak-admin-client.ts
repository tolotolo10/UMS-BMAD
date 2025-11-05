/**
 * Mock for @keycloak/keycloak-admin-client
 */

export default class KcAdminClient {
  auth: any;
  users: any;
  realms: any;

  constructor() {
    this.auth = jest.fn();
    this.users = {
      find: jest.fn(),
      create: jest.fn(),
      findOne: jest.fn(),
    };
    this.realms = {
      findOne: jest.fn(),
    };
  }
}
