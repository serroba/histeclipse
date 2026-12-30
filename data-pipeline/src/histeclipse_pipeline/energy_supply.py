"""Global UNdata Energy Balance transaction keys, XML and CSV SHA-256 pins.

The signs are the original reporting signs. Statistical differences are subtracted
from supply. Non-energy use is included in consumption and deducted for final
energy. CHP is a subset of transformation. Missing transactions stay absent.
"""

PINS = {
    "primaryProduction": (
        ".B09_TE.B01_01.HSO",
        "80e124b4e28536c020497ef7794d3842aca999f7d3b9763fa58b47d1d42819dd",
        "8fd1be9e9a74e51c48c64c8f21723a8a0cbbf1a11585a6f855381c55a8169f86",
    ),
    "imports": (
        ".B09_TE.B02_03.HSO",
        "94541b2bf5a5d1984c12824eef787d037107c3d855d954f4a7ed2c8013f6a430",
        "f05541f787703a3592398cccfd922a748d4a764c28a22ad3da15beba8d2cf2a8",
    ),
    "exports": (
        ".B09_TE.B03_04.HSO",
        "cefdb0948662bb3c7dbd5b5616fb3b6d2990254e4115f29c0dec7dba64a6c5ef",
        "3869f4316ad0882bf7da0d9939e1d0c840f60c328fc9b41b8ba3d6e3890042ca",
    ),
    "marineBunkers": (
        ".B09_TE.B04_051.HSO",
        "03008a9bc44df47720586bd0a205f2ce19a012222843231c14d60b88aa846ea8",
        "8ae840a18c0b56e7c064d96a4f40a67e7a8a126f6dfee2623081189c6ae09064",
    ),
    "aviationBunkers": (
        ".B09_TE.B05_052.HSO",
        "3c9e9ea79c59b551c61ee2a0e26939d09430692aac77e9237efb31d7f284590b",
        "25a2939e873724ae8e1417fc5580d87a8e5c8a251391576e6d50dbf62bf58410",
    ),
    "stockChanges": (
        ".B09_TE.B06_06.HSO",
        "991d8f6144c0da0a6c32fa9fb0eed6896071ca9fec49483647e8a3d4ba3b6536",
        "8e195959b0f4ebfb59e4ebbd49f27ba2858c69f7e10655aac822341b00a8d7d9",
    ),
    "supply": (
        ".B09_TE.B07_GA.HSO",
        "9b75123312abaee25b46a162f8e8fa21046d8241005c4b5e684f19d0108725c5",
        "ce319c243ec4d22e683af45f71bc1014121b65822f2753e0587a4b8b30c71eba",
    ),
    "statisticalDifference": (
        ".B09_TE.B08_SD.HSO",
        "0110f5b3b4171945c467aa8c0ac0566818cb7b9ff1852b64ae97b8706f2933b9",
        "9a6a917faeb70d3ed1bfa72f9c1ea0c5d8e3bc15de79a1fa6e5843d0644abc33",
    ),
    "transfers": (
        ".B09_TE.B09_07.HSO",
        "2f825c5acd6e80d68069be215251d1d68a0690aafa4b1a16bf35ccd2f30492f5",
        "4ded4d14d3016c26d7a3e8da9267195f8abcb9d0ea301aba6e70d6604410eacc",
    ),
    "transformation": (
        ".B09_TE.B10_08.HSO",
        "46a6314689b5437241d14b4b7e796189c1e0489f0342c606645effd96c827c85",
        "b32d797a9b5ddaca1bbd7f7aa6701537eb8c655f4357ce259d9f026f0574761f",
    ),
    "ownUse": (
        ".B09_TE.B22_09.HSO",
        "de5ebfa263ed6f44023a428465da8dc60b0c90e8a7dddd3892ed8ccfdd0f1501",
        "d75edaa21dadae59952e81b270aec801c7941a48cb8035728e0c27cd87b48c38",
    ),
    "losses": (
        ".B09_TE.B23_101.HSO",
        "45b4519850e5bae2a6470658267eb066aaf2ec860eafe8328b807acb257bc0de",
        "7c7175b47f5e76e40a78d8096824e0b688795024e86837be7e1a15b7dbd0e516",
    ),
    "consumption": (
        ".B09_TE.B24_NA.HSO",
        "42c9dae553e898e9c6a817b6877b31cfa1229c3cec727b44f26aeb3398ad2f24",
        "7c9bdfbaaa868e97d4a1290ff2b64170fa9767cc2ff1f4ff69eb05d226ad291f",
    ),
    "nonEnergyUse": (
        ".B09_TE.B52_11.HSO",
        "a2a6e33a8688d51fe5b500dade4d196c10f7ce7d8954527cffe98adc5ce67fb1",
        "26c9ef020a5a35bfbdb9b362536f5e576d3901cf2b6d9ac35dfa677d958e6f80",
    ),
    "chpBalance": (
        ".B09_TE.B12_08821.HSO",
        "2b19b6194f4753279520d06a9853d1b1d6d707e68c698fdc9df7ba60a2b9dae8",
        "8fda3d3c6f5bfbf2707217cbd497d25ba99da4990dbbeda7251961a889e13ac1",
    ),
    "chpPrimaryCoalPeat": (
        ".B00_CL.B12_08821.HSO",
        "f73a6afe47a3ce3ca4e92f4c88e148ff88bec0e54d832e85c3175f2a3a71baa1",
        "e1e881b9a70b1497de0a7e5a824c0bb71fc73f86b8572584fb0464a89fc6d28d",
    ),
    "chpCoalPeatProducts": (
        ".B01_CP.B12_08821.HSO",
        "549e068d78f74de8cb35720becf962c72392d1e405e70091c505f0a993ba35ed",
        "8d5b15ec51de56160cc3aca9779074f7e49880dfa7c582ffe703bd0ff057bddb",
    ),
    "chpPrimaryOil": (
        ".B02_PO.B12_08821.HSO",
        "a2d6afa2d028f56b5b7749817e159406134814701c1f250b0c17ce96dc1f2e22",
        "9421ca5feaa430144a9b0c9274170f673480ab540989e19802ecb2d37e57c35b",
    ),
    "chpOilProducts": (
        ".B03_OP.B12_08821.HSO",
        "f4d068957964dd1792295bd44c035dd4e337790f0961cc5b83727e756a078e72",
        "712c2ebc55298b5393fbbc45d58a0695e90093f327f555e9a668a3ed4fca03f2",
    ),
    "chpGas": (
        ".B04_NG.B12_08821.HSO",
        "d9a6822c2085f63d671783776132dc7aae708ef390c19ced9f869d538e6c11ac",
        "3e04bddc7798c3ff1fe1a8c9d55657294707347af76b62d9341e56d6e5a4e951",
    ),
    "chpBiofuelsWaste": (
        ".B05_BW.B12_08821.HSO",
        "eb650e3cf9df4bf5069d6380a966fe9e248b451ee45c0ea9395c9e3c98fe5cf0",
        "fac57b949af69d95c9a28a34ee7833ea205488abd9c2d1e94b9cecc416c44fba",
    ),
    "primaryElectricity": (
        ".B07_EL.B01_01.HSO",
        "9d64c98abfd68920d3120cc20f0fc8761bc722233e68606ee460c72b94e92883",
        "78cae086c3f5a4846223d9cad6d1a229c9909472f9b967da234e3670c3494e96",
    ),
    "electricityOnly": (
        ".B07_EL.B11_08811.HSO",
        "f87162042e64eb7afc95ccf861522faf4bf969754b9ea34cf898a4b7586f69ca",
        "3b2cd0a3e0ad5110bec76127fd99e1b378e4de4460556c8c97ac7bf67393ac11",
    ),
    "electricityToHeat": (
        ".B07_EL.B13_08831.HSO",
        "be01fdfdd25d4f8b0e3a097bc67b8d6e4f644a4c534153a7bb5f7e6de16b7723",
        "dacac9495cebbbee100abf04163cac212aa15fab5f0ecd5129ad8c0d73472690",
    ),
    "electricityStatisticalDifference": (
        ".B07_EL.B08_SD.HSO",
        "908957e17273a1d6dc23c6c1b78c82f83a612629e941db8c9c805a968d5a3146",
        "5e9e19622d13b9660f5145256dbe28a15a8ba78cb38811acd1063414ea83af1d",
    ),
    "primaryHeat": (
        ".B08_HT.B01_01.HSO",
        "5005d68bf2a8199238ab8ce15e9b6293e38651f41410da48418045d9b77568d0",
        "906328630e012ea0435cf37a16684517e8a3c8cc87598b3d82445d3fd6a4dd39",
    ),
    "heatOnly": (
        ".B08_HT.B13_08831.HSO",
        "65f9c2300d48bbb649d9031a283a18e611a7d369409abccd907b6a9b1b811304",
        "c36484961c53cc52ee8aeff1cf0289c7da1a9d7aeea17a2b22735a0a8319c799",
    ),
    "heatImports": (
        ".B08_HT.B02_03.HSO",
        "6e495a3c23ec1fe85ee2d2c06afa1afb4a4fc27d8a5196cd39362aa40f78b7dd",
        "794663517fd01f9c04ac157c953c476f6a648fc37628df04a33ff57b048a27c2",
    ),
    "heatStatisticalDifference": (
        ".B08_HT.B08_SD.HSO",
        "5aad9e7a07fcea1466d13ac6d3bc2b879e9303bb92d453ee283cb978ffce3074",
        "dcf4ea73ada1020c18bad0f603a8e867911c51f13112dc4fda537cf76af870d8",
    ),
    "heatOwnUse": (
        ".B08_HT.B22_09.HSO",
        "cb1b51b2039895f8d32c0e55a473d34362383a8faba6305e2082a2f7bd6a0b39",
        "28084c842adc372c408db773560afd4cb7047d48bf6d9f9d954f790d3d30ae66",
    ),
    "heatLosses": (
        ".B08_HT.B23_101.HSO",
        "2f36550393b581fdfd347df9088e073f1e24209302b28fe2d3e82a7d3482f1f1",
        "e03f1fd15915e8947202c3766cda620d95a42856b6e067bad453a593f10f25b2",
    ),
    "heatExports": (
        ".B08_HT.B03_04.HSO",
        "89be70ba09a57ae71b32c0aed74202fe65d546124df3da5efea2ceff4e54a9ef",
        "ec99c8d427181c8c7279dcd8ff73097c90679238fe1b09c4d56c4102ddb8022e",
    ),
    "chpNuclear": (
        ".B06_NU.B12_08821.HSO",
        "a62d3144c98cf3d5db72638f186cc4cb6c247244dc2cd528f90afddfce3705db",
        "f1d4b8a952e4874a918103b4549e409be59d87bced6acf6b5affe03977124e61",
    ),
}

SIGNED = {
    "heatOnly",
    "exports",
    "marineBunkers",
    "aviationBunkers",
    "stockChanges",
    "statisticalDifference",
    "transfers",
    "transformation",
    "ownUse",
    "losses",
    "chpBalance",
    "chpPrimaryCoalPeat",
    "chpCoalPeatProducts",
    "chpPrimaryOil",
    "chpOilProducts",
    "chpGas",
    "chpBiofuelsWaste",
    "electricityToHeat",
    "electricityStatisticalDifference",
    "heatStatisticalDifference",
    "heatOwnUse",
    "heatLosses",
    "heatExports",
    "chpNuclear",
}
