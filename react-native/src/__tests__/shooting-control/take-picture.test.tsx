import { ShootingControlCommand, ThetaDevice } from '../..';
import { NativeModules } from 'react-native';

const thetaBle = NativeModules.ThetaBleClientReactNative;

beforeEach(() => {
  jest.clearAllMocks();
});

const devId = 1;
const devName = '0123456789';

test('Call takePicture normal', async () => {
  jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
    jest.fn(async (id) => {
      expect(id).toBe(devId);
    }),
  );

  async function callTakePicture(device: ThetaDevice) {
    const service = new ShootingControlCommand(device);
    return new Promise((resolve) => {
      service.takePicture((error) => {
        expect(error).toBeUndefined();
        resolve(error);
      });
    });
  }

  await callTakePicture(new ThetaDevice(devId, devName));

  expect(thetaBle.nativeTakePicture).toHaveBeenCalledWith(devId);
});

test('Call takePicture without complete', async () => {
  jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
    jest.fn(async (id) => {
      expect(id).toBe(devId);
    }),
  );

  const device = new ThetaDevice(devId, devName);
  const service = new ShootingControlCommand(device);
  service.takePicture();

  expect(thetaBle.nativeTakePicture).toHaveBeenCalledWith(devId);
});

test('Exception for Call takePicture', async () => {
  jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
    jest.fn(async (id) => {
      expect(id).toBe(devId);
      throw 'error';
    }),
  );

  async function callTakePicture(device: ThetaDevice) {
    return new Promise((resolve) => {
      const service = new ShootingControlCommand(device);
      service.takePicture((error) => {
        expect(error).toBe('error');
        resolve(error);
      });
    });
  }

  await callTakePicture(new ThetaDevice(devId, devName));

  expect(thetaBle.nativeTakePicture).toHaveBeenCalledWith(devId);
});

test('Retry takePicture after error', async () => {
  let callCount = 0;
  
  jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
    jest.fn(async (id) => {
      expect(id).toBe(devId);
      callCount++;
      if (callCount === 1) {
        throw 'first call error';
      }
      // Second call succeeds
    }),
  );

  const device = new ThetaDevice(devId, devName);
  const service = new ShootingControlCommand(device);

  // First call should fail
  await new Promise((resolve) => {
    service.takePicture((error) => {
      expect(error).toBe('first call error');
      resolve(error);
    });
  });

  // Second call should succeed
  await new Promise((resolve) => {
    service.takePicture((error) => {
      expect(error).toBeUndefined();
      resolve(error);
    });
  });

  expect(thetaBle.nativeTakePicture).toHaveBeenCalledTimes(2);
  expect(callCount).toBe(2);
});

test('Multiple sequential takePicture calls', async () => {
  let callCount = 0;

  jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
    jest.fn(async (id) => {
      expect(id).toBe(devId);
      callCount++;
    }),
  );

  const device = new ThetaDevice(devId, devName);
  const service = new ShootingControlCommand(device);

  // First takePicture
  await new Promise((resolve) => {
    service.takePicture((error) => {
      expect(error).toBeUndefined();
      resolve(error);
    });
  });

  // Second takePicture
  await new Promise((resolve) => {
    service.takePicture((error) => {
      expect(error).toBeUndefined();
      resolve(error);
    });
  });

  // Third takePicture
  await new Promise((resolve) => {
    service.takePicture((error) => {
      expect(error).toBeUndefined();
      resolve(error);
    });
  });

  expect(thetaBle.nativeTakePicture).toHaveBeenCalledTimes(3);
  expect(callCount).toBe(3);
});
