const DATABASE_NAME = "diosbrillo-store";
const DATABASE_VERSION = 1;
const PRODUCT_STORE = "admin-products";

function openDatabase() {
  if (!("indexedDB" in window)) {
    return Promise.reject(new Error("This browser does not support local product storage."));
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PRODUCT_STORE)) {
        database.createObjectStore(PRODUCT_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open product storage."));
  });
}

export async function getAdminProducts() {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PRODUCT_STORE, "readonly");
    const request = transaction.objectStore(PRODUCT_STORE).getAll();
    let records = [];

    request.onsuccess = () => {
      records = request.result;
    };
    transaction.oncomplete = () => {
      database.close();
      resolve(records.map(({ image, ...product }) => ({
        ...product,
        imageUrl: URL.createObjectURL(image),
      })));
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not load saved products."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("Loading saved products was interrupted."));
    };
  });
}

export async function saveAdminProduct(product) {
  const database = await openDatabase();
  const { imageFile, ...productDetails } = product;
  const record = { ...productDetails, image: imageFile };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PRODUCT_STORE, "readwrite");
    transaction.objectStore(PRODUCT_STORE).add(record);
    transaction.oncomplete = () => {
      database.close();
      resolve({
        ...productDetails,
        imageUrl: URL.createObjectURL(imageFile),
      });
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not save this product."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("Saving this product was interrupted."));
    };
  });
}

export async function deleteAdminProduct(productId) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PRODUCT_STORE, "readwrite");
    transaction.objectStore(PRODUCT_STORE).delete(productId);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not delete this product."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("Deleting this product was interrupted."));
    };
  });
}
