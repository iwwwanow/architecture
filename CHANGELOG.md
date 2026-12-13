# [1.12.0](https://github.com/iwwwanow/architecture/compare/v1.11.0...v1.12.0) (2026-12-13)


### Bug Fixes

* **rules:** point the arch-rel-01 etalon at the server config ([2be450b](https://github.com/iwwwanow/architecture/commit/2be450b374d78a21456a621dbd9802a3111ab91e))


### Features

* **eslint-config:** close an entire workspace package to application ([03e9f6c](https://github.com/iwwwanow/architecture/commit/03e9f6c55b5cacc0d2d6bf24846da40e342ac5dd))

# [1.11.0](https://github.com/iwwwanow/architecture/compare/v1.10.0...v1.11.0) (2026-12-12)


### Bug Fixes

* **eslint-config:** close the undeclared workspace subpaths in application ([d6b0365](https://github.com/iwwwanow/architecture/commit/d6b0365b4c1247a86a8fa582df914902f92ff9d6))
* **eslint-config:** refuse a deep import under a declared subpath ([37ff523](https://github.com/iwwwanow/architecture/commit/37ff523b271e4d04a28f3df8fc39f479c9af8bd4))


### Features

* **eslint-config:** enforce directory barrels in every layer ([380b6b3](https://github.com/iwwwanow/architecture/commit/380b6b38225821a43b01abfbe3c2b2273bfbbb55))
* **rules:** allow an errorText helper over t in presentation/utils ([623fce2](https://github.com/iwwwanow/architecture/commit/623fce2a356fdbb0f12030bf7f7595196394b5a1))
* **rules:** keep a dependency-free use case in place ([1fd89af](https://github.com/iwwwanow/architecture/commit/1fd89af801b62a1419d1aeea63142be7d4d7fe98))

# [1.10.0](https://github.com/iwwwanow/architecture/compare/v1.9.0...v1.10.0) (2026-12-12)


### Features

* **eslint-config:** enforce the service layer barrels through aliases ([4889ee1](https://github.com/iwwwanow/architecture/commit/4889ee1e84986a43fd5893d73ceaca4077826574))

# [1.9.0](https://github.com/iwwwanow/architecture/compare/v1.8.1...v1.9.0) (2026-12-12)


### Features

* **eslint-config:** import types with a top-level import type statement ([c559397](https://github.com/iwwwanow/architecture/commit/c559397d5206da6862432fe39ed8f5cc75cb94d8))

## [1.8.1](https://github.com/iwwwanow/architecture/compare/v1.8.0...v1.8.1) (2026-12-08)


### Bug Fixes

* **eslint-config:** allow the service edges the rules already require ([df870f4](https://github.com/iwwwanow/architecture/commit/df870f43a5a8ac7023b06efd3f495bb5c51b3615))

# [1.8.0](https://github.com/iwwwanow/architecture/compare/v1.7.1...v1.8.0) (2026-12-08)


### Features

* **rules:** add the mapper form rule (arch-nam-06) ([b068cb8](https://github.com/iwwwanow/architecture/commit/b068cb8179460e98b43bc2f1cc5cbcf34033d24e))
* **rules:** localize the message registry in application and add the component/hook rule ([81fc66c](https://github.com/iwwwanow/architecture/commit/81fc66ce1df1412c742eaf9c099953c74c31036e))

## [1.7.1](https://github.com/iwwwanow/architecture/compare/v1.7.0...v1.7.1) (2026-12-07)


### Bug Fixes

* **eslint-config:** build type declarations from JSDoc in CI ([16f7f4e](https://github.com/iwwwanow/architecture/commit/16f7f4e59fbbdd2cb3a02de18ea5148a0075257e))
* **eslint-config:** build types in the check job and ship them as an artifact ([366492e](https://github.com/iwwwanow/architecture/commit/366492e8c7a623c12f1dc667f45298a86d948fc4))

# [1.7.0](https://github.com/iwwwanow/architecture/compare/v1.6.1...v1.7.0) (2026-12-07)


### Features

* **eslint-config:** ship type declarations for the public API ([0101fd7](https://github.com/iwwwanow/architecture/commit/0101fd7988a0ceaaff1a06daadd93cd37693e184))

## [1.6.1](https://github.com/iwwwanow/architecture/compare/v1.6.0...v1.6.1) (2026-12-07)


### Bug Fixes

* **process:** one owner commits to master without pull requests ([aad281b](https://github.com/iwwwanow/architecture/commit/aad281be4ee605f8ddf7d52c710493fbe13976dc))

# [1.6.0](https://github.com/iwwwanow/architecture/compare/v1.5.0...v1.6.0) (2026-12-07)


### Features

* **eslint-config:** make infrastructure sub-areas boundaries in the service profile ([be797e5](https://github.com/iwwwanow/architecture/commit/be797e53a71f256196ad129d1a20d4d22c1ee5db))

# [1.5.0](https://github.com/iwwwanow/architecture/compare/v1.4.0...v1.5.0) (2026-12-07)


### Features

* **rules:** move txt-02 to draft with the service and web etalons ([5d2c267](https://github.com/iwwwanow/architecture/commit/5d2c267087ea0a0d4a4629346a8d048bf9be3d58))

# [1.4.0](https://github.com/iwwwanow/architecture/compare/v1.3.1...v1.4.0) (2026-12-07)


### Bug Fixes

* **rules:** align txt-02 with the message contract in service ([1c53f44](https://github.com/iwwwanow/architecture/commit/1c53f4426d1fbffb09461e82b59492b2ba45726a))
* **rules:** restrict nam-01 to web and service, name tests by boundary ([7b27bbe](https://github.com/iwwwanow/architecture/commit/7b27bbef3b874534a73a5b984eff9384fb5db67a))


### Features

* **eslint-config:** split infrastructure into sub-area boundaries ([88fee4d](https://github.com/iwwwanow/architecture/commit/88fee4ddf941a3a17bbabf2ae3dd3ca30a417764))
* **rules:** add the user error code registry (txt-02) ([2c44887](https://github.com/iwwwanow/architecture/commit/2c4488742d72897845e856de30d3770b86085ab5))

## [1.3.1](https://github.com/iwwwanow/architecture/compare/v1.3.0...v1.3.1) (2026-12-07)


### Bug Fixes

* **rules:** point web etalons at the infrastructure contour ([4e32817](https://github.com/iwwwanow/architecture/commit/4e328178b46b51ad77f0f0079d48ede62a88ba34))

# [1.3.0](https://github.com/iwwwanow/architecture/compare/v1.2.0...v1.3.0) (2026-12-07)


### Features

* **eslint-config:** add the service profile ([05d7557](https://github.com/iwwwanow/architecture/commit/05d75573d8b02f2a0956af0d9d056e8dcbba8c5c))

# [1.2.0](https://github.com/iwwwanow/architecture/compare/v1.1.0...v1.2.0) (2026-12-07)


### Bug Fixes

* **profiles:** mark the xtc server and lib layouts as debt ([fa7fa42](https://github.com/iwwwanow/architecture/commit/fa7fa428b7d2dcb1edfa1a72846eadd62fb9c005))
* **rules:** apply the 07.12 playbook review ([f9774cd](https://github.com/iwwwanow/architecture/commit/f9774cd72c0aacbdfa0c5bfd1bd9084d5b95c71f))
* **rules:** close the gaps left by the kanalveschaniya service refactor ([a15ee98](https://github.com/iwwwanow/architecture/commit/a15ee982bd356fc7bf6411eae572d6ea6898e299))
* **rules:** follow the kanalveschaniya infrastructure migration ([eec899d](https://github.com/iwwwanow/architecture/commit/eec899d45999aaa44b82dc1d7b343ad4447f7326))
* **rules:** keep the bnd-01 sub-area ban on review ([ad9925e](https://github.com/iwwwanow/architecture/commit/ad9925e57650ac6797f7ac08359db3846b71f609))
* **rules:** name the localization loader t.localization.ts ([a0b8592](https://github.com/iwwwanow/architecture/commit/a0b8592e533f2846705a89ec763c4e8ed7c5e422))
* **rules:** point the rel-08 etalon at the handlers directory ([11f0fd9](https://github.com/iwwwanow/architecture/commit/11f0fd992e57c9a597368e415152330b4e57f26b))


### Features

* **rules:** add the transport scope for a client connection lifecycle ([4d7f965](https://github.com/iwwwanow/architecture/commit/4d7f965d4c10224ec22018edcffe9ecf4be0e0fe))
* **rules:** cover service scopes and the logging module ([a678905](https://github.com/iwwwanow/architecture/commit/a678905ad8569183657a6d86b2d04dd0b499e3bb))
* **rules:** unify localization in presentation and pin main.ts to entrypoints ([edbaea0](https://github.com/iwwwanow/architecture/commit/edbaea0dee5b67a016d5ac216207891ea7354073))

# [1.1.0](https://github.com/iwwwanow/architecture/compare/v1.0.0...v1.1.0) (2026-12-06)


### Bug Fixes

* **check:** fail on malformed rule headings ([3ebc00e](https://github.com/iwwwanow/architecture/commit/3ebc00e175cd3699421d413538773789fe5d4936))
* **check:** skip fenced and indented code when checking links ([1fabf7a](https://github.com/iwwwanow/architecture/commit/1fabf7a16f070c14f572ef0a98e773d4d7a4ee47))
* **check:** validate status, deprecation and group numbering ([dc121e4](https://github.com/iwwwanow/architecture/commit/dc121e45a58c6095e5c98eabf52409ed919144c5))
* **ci:** run rule tests before the rules check ([5ff7e51](https://github.com/iwwwanow/architecture/commit/5ff7e51bc7f306732369cee37b59ddf86b44dc2d))
* **rules:** align formulations with the review ([6bb7422](https://github.com/iwwwanow/architecture/commit/6bb74223ad8b932ffed555cae5f9a96a986ffdcd))
* **rules:** point db-02 at the flat documentation path ([af573a3](https://github.com/iwwwanow/architecture/commit/af573a338f9b87320115aa2cc847629539dd761d))
* **rules:** refresh etalons after the project refactors ([e9162d2](https://github.com/iwwwanow/architecture/commit/e9162d2e441d2b97946367714302fe3f3304ff18))


### Features

* **check:** compare profile group lists with Applies to ([33966e0](https://github.com/iwwwanow/architecture/commit/33966e0abfeaca6e53214ad0bb8c7fc738baefef))
* **check:** verify etalon paths locally ([66ca4eb](https://github.com/iwwwanow/architecture/commit/66ca4eb0b7f2f0f7e2d308b75722985e63b94871))
* **eslint-config:** publish the web profile as a package ([1af0cad](https://github.com/iwwwanow/architecture/commit/1af0caddc2585186d9b9e031ab9f71b68c9a143a))
* **rules:** a localization file per locale ([4f533da](https://github.com/iwwwanow/architecture/commit/4f533da00e9ea5b7bc08d2742aa5fd53ca7ff078))
* **rules:** add the entrypoints and UI error rules ([7f8acfc](https://github.com/iwwwanow/architecture/commit/7f8acfc0c31198f9ce77d7287158082e2a39b458))
