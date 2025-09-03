import { config } from './index';

export const agoraConfig = {
  appId: config.agora.appId,
  appCertificate: config.agora.appCertificate,
  tokenExpirationTime: 3600, // 1 hour
  privilegeExpirationTime: 3600, // 1 hour
};

export const agoraRoles = {
  PUBLISHER: 1,
  SUBSCRIBER: 2,
} as const;

export type AgoraRole = typeof agoraRoles[keyof typeof agoraRoles];
