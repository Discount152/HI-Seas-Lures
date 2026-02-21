/**
 * Webpack plugin to normalize Windows path casing in module identifiers.
 * Fixes the issue where webpack treats D:\Dev\ and D:\dev\ as different paths.
 */
class PathNormalizerPlugin {
  normalizePath(path) {
    if (!path || typeof path !== 'string') return path;
    // Normalize Windows drive letter to lowercase throughout the entire path
    // This handles paths like D:\Dev\... and D:\dev\... to become d:\dev\...
    return path.replace(/([A-Z]):([\\/])/g, (match, drive, sep) => {
      return drive.toLowerCase() + ':' + sep;
    });
  }

  apply(compiler) {
    // Normalize module resource paths only after modules are fully resolved
    // This avoids interfering with Next.js's module resolution
    compiler.hooks.compilation.tap('PathNormalizerPlugin', (compilation) => {
      // Normalize after modules are finished building
      compilation.hooks.finishModules.tap('PathNormalizerPlugin', (modules) => {
        for (const module of modules) {
          // Only normalize file system paths (those containing drive letters)
          if (module.resource && typeof module.resource === 'string' && /^[A-Za-z]:/.test(module.resource)) {
            const normalized = this.normalizePath(module.resource);
            if (normalized !== module.resource) {
              module.resource = normalized;
            }
          }
        }
      });
    });
  }
}

module.exports = PathNormalizerPlugin;
