import { RtcTokenBuilder, RtcRole } from 'agora-access-token';
import { agoraConfig, agoraRoles, AgoraRole } from '../../config/agora';
import { CustomError } from '../../middleware';

export interface AgoraTokenRequest {
  channelName: string;
  uid: string;
  role: 'publisher' | 'subscriber';
  expirationTime?: number;
}

export interface AgoraTokenResponse {
  token: string;
  appId: string;
  channelName: string;
  uid: string;
  role: string;
  expirationTime: number;
}

export class AgoraService {
  private static instance: AgoraService;

  private constructor() {}

  public static getInstance(): AgoraService {
    if (!AgoraService.instance) {
      AgoraService.instance = new AgoraService();
    }
    return AgoraService.instance;
  }

  /**
   * Generate RTC token for Agora channel
   */
  public generateRtcToken(request: AgoraTokenRequest): AgoraTokenResponse {
    try {
      const { channelName, uid, role, expirationTime = 3600 } = request;

      // Validate inputs
      if (!channelName || !uid) {
        throw new CustomError('Channel name and UID are required', 400);
      }

      if (!agoraConfig.appId || !agoraConfig.appCertificate) {
        throw new CustomError('Agora configuration is missing', 500);
      }

      // Convert role string to Agora role
      const agoraRole = role === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

      // Calculate expiration timestamp
      const currentTimestamp = Math.floor(Date.now() / 1000);
      const privilegeExpiredTs = currentTimestamp + expirationTime;

      // Generate token
      const token = RtcTokenBuilder.buildTokenWithUid(
        agoraConfig.appId,
        agoraConfig.appCertificate,
        channelName,
        parseInt(uid) || 0,
        agoraRole,
        privilegeExpiredTs
      );

      return {
        token,
        appId: agoraConfig.appId,
        channelName,
        uid,
        role,
        expirationTime,
      };
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to generate Agora token', 500);
    }
  }

  /**
   * Generate RTC token with string UID
   */
  public generateRtcTokenWithStringUid(request: AgoraTokenRequest): AgoraTokenResponse {
    try {
      const { channelName, uid, role, expirationTime = 3600 } = request;

      // Validate inputs
      if (!channelName || !uid) {
        throw new CustomError('Channel name and UID are required', 400);
      }

      if (!agoraConfig.appId || !agoraConfig.appCertificate) {
        throw new CustomError('Agora configuration is missing', 500);
      }

      // Convert role string to Agora role
      const agoraRole = role === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

      // Calculate expiration timestamp
      const currentTimestamp = Math.floor(Date.now() / 1000);
      const privilegeExpiredTs = currentTimestamp + expirationTime;

      // Generate token with string UID
      const token = RtcTokenBuilder.buildTokenWithAccount(
        agoraConfig.appId,
        agoraConfig.appCertificate,
        channelName,
        uid,
        agoraRole,
        privilegeExpiredTs
      );

      return {
        token,
        appId: agoraConfig.appId,
        channelName,
        uid,
        role,
        expirationTime,
      };
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw new CustomError('Failed to generate Agora token', 500);
    }
  }

  /**
   * Validate channel name format
   */
  public validateChannelName(channelName: string): boolean {
    // Agora channel names can contain letters, numbers, hyphens, and some special characters
    // Note: hyphen must be at the end of character class to avoid range interpretation
    const channelNameRegex = /^[a-zA-Z0-9!#$%&()+:;<=.>?@[\]^_`{|}~-]{1,64}$/;
    return channelNameRegex.test(channelName);
  }

  /**
   * Validate UID format
   */
  public validateUid(uid: string): boolean {
    // UID can be a number (0-2^32-1) or a string (1-255 characters)
    if (/^\d+$/.test(uid)) {
      const numUid = parseInt(uid);
      return numUid >= 0 && numUid <= 4294967295; // 2^32 - 1
    }
    return uid.length >= 1 && uid.length <= 255;
  }

  /**
   * Get Agora app configuration (without sensitive data)
   */
  public getAppConfig() {
    return {
      appId: agoraConfig.appId,
      tokenExpirationTime: agoraConfig.tokenExpirationTime,
      privilegeExpirationTime: agoraConfig.privilegeExpirationTime,
    };
  }

  /**
   * Test Agora credentials by generating a test token
   */
  public testCredentials(): { success: boolean; message: string; details?: any } {
    try {
      // Check if credentials are configured
      if (!agoraConfig.appId || !agoraConfig.appCertificate) {
        return {
          success: false,
          message: 'Agora credentials not configured',
          details: {
            appId: agoraConfig.appId ? 'Present' : 'Missing',
            appCertificate: agoraConfig.appCertificate ? 'Present' : 'Missing'
          }
        };
      }

      // Check if using demo credentials
      if (agoraConfig.appId === 'demo-app-id' || agoraConfig.appCertificate === 'demo-app-certificate') {
        return {
          success: false,
          message: 'Using demo credentials - not valid for production',
          details: {
            appId: agoraConfig.appId,
            appCertificate: 'demo-app-certificate'
          }
        };
      }

      // Try to generate a test token
      const testToken = this.generateRtcToken({
        channelName: 'test-channel',
        uid: 'test-user',
        role: 'publisher',
        expirationTime: 60 // 1 minute for testing
      });

      return {
        success: true,
        message: 'Agora credentials are valid and working!',
        details: {
          appId: agoraConfig.appId,
          tokenGenerated: true,
          testChannel: 'test-channel',
          testUid: 'test-user'
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Agora credentials test failed',
        details: {
          error: error instanceof Error ? error.message : 'Unknown error',
          appId: agoraConfig.appId ? 'Present' : 'Missing',
          appCertificate: agoraConfig.appCertificate ? 'Present' : 'Missing'
        }
      };
    }
  }
}
