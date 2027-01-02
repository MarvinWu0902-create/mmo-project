import { SOLO, type Dial } from '@hengmu/net';

/** 沒有連線：接起來什麼都不做，測試與其他連線可以用它當墊底。 */
export const solo: Dial = async () => SOLO;
