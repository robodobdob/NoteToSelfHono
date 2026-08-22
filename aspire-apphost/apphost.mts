// Aspire TypeScript AppHost
// For more information, see: https://aspire.dev

import { ContainerLifetime, createBuilder } from './.aspire/modules/aspire.mjs';

const builder = await createBuilder();

const creationScript = `
  IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notes')
  BEGIN
    CREATE TABLE Notes (
      Id UNIQUEIDENTIFIER PRIMARY KEY,
      Title NVARCHAR(255) NOT NULL,
      Description NVARCHAR(MAX),
      Tags NVARCHAR(200),
      Rating INT,
      IsPrivate BIT,
      StorageUrl NVARCHAR(255),
      FileName NVARCHAR(255),
      FileContentType NVARCHAR(255),
      SearchText NVARCHAR(255),
      CreatedAt DATETIME
    )
  END
`;

const sql = await builder.addSqlServer("sql");
//await sql.withLifetime(ContainerLifetime.Persistent);
const database = await sql.addDatabase("NoteToSelf").withCreationScript(creationScript);

const pinCode = await builder.addParameter("pin-code");

const storage = await builder.addAzureStorage("storage")
  .runAsEmulator({
//      configureContainer: async (azurite) => {
 //         await azurite.withLifetime(ContainerLifetime.Persistent);
  //    }
  })
  .addBlobs("Files");

await builder.addJavaScriptApp('bun-api', '../src')
  .withRunScript('dev')
  .withBun()
  .withReference(database, { connectionName: "DatabaseConnection" })
  .withReference(storage, { connectionName: "StorageConnection" })
  .withEnvironment("PIN_CODE", pinCode)
  .withHttpEndpoint({ port: 3000, isProxied: false });

await builder.build().run();
