// Payment Gateway Central Config - Strictly Pi Network Testnet Only
import { PI_APP_ID } from '../lib/piAuth';

export const PI_TESTNET_APP_ID = PI_APP_ID;
export const PI_APP_WALLET_REF = 'GCYVS2ZHWCEG3SIQKYVVEGD5QMKJSPGA7IH3DCPSKETEDQTMUSEYFFE7';

export const isPiCustomerPaymentEnabled = (): boolean => true;
export const isPiSandboxMode = (): boolean => true;

export const getPiWalletAddress = (): string => PI_APP_WALLET_REF;
export const PI_WALLET_ADDRESS = PI_APP_WALLET_REF;

export const PI_CONFIG = {
  appId: PI_TESTNET_APP_ID,
  token: 'Pi',
  sandbox: true,
  network: 'Pi Browser Only - Testnet',
  address: PI_APP_WALLET_REF,
  warning: 'Pay with Pi Testnet in Pi Browser using official Pi SDK',
};
