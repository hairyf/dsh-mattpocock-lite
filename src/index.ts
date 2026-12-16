import type { Context } from '@deepseek-ai/cordis'
import { resolvePaths } from './lib/home'
import { MattPocockLiteInstaller } from './lib/installer'
import { provideMattPocockLiteRemote } from './remote'
import { PACKAGE_NAME } from './shared'

export const name = PACKAGE_NAME

export function apply(ctx: Context): void {
  const installer = new MattPocockLiteInstaller({
    paths: resolvePaths(),
    log: message => console.warn(`[${PACKAGE_NAME}] ${message}`),
  })
  void installer.start()
  provideMattPocockLiteRemote(ctx, installer)
}
