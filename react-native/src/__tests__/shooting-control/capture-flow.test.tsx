import { CaptureModeEnum, FileFormatEnum, MaxRecordableTimeEnum, ShootingControlCommand, ThetaDevice, BleServiceEnum } from '../..';
import { NativeModules } from 'react-native';

const thetaBle = NativeModules.ThetaBleClientReactNative;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(thetaBle.nativeContainService).mockImplementation(
    jest.fn(async () => {
      return true;
    }),
  );
});

afterEach(() => {
  thetaBle.nativeContainService = jest.fn();
  thetaBle.nativeSetCaptureMode = jest.fn();
  thetaBle.nativeSetFileFormat = jest.fn();
  thetaBle.nativeSetMaxRecordableTime = jest.fn();
  thetaBle.nativeTakePicture = jest.fn();
});

const devId = 1;
const devName = '0123456789';

describe('Capture flow tests', () => {
  test('Full capture flow: configure and takePicture via ThetaDevice', async () => {
    // Mock all native calls
    jest.mocked(thetaBle.nativeSetCaptureMode).mockImplementation(
      jest.fn(async (id, mode) => {
        expect(id).toBe(devId);
        expect(mode).toBe(CaptureModeEnum.IMAGE);
      }),
    );

    jest.mocked(thetaBle.nativeSetFileFormat).mockImplementation(
      jest.fn(async (id, format) => {
        expect(id).toBe(devId);
        expect(format).toBe(FileFormatEnum.IMAGE_5K);
      }),
    );

    jest.mocked(thetaBle.nativeSetMaxRecordableTime).mockImplementation(
      jest.fn(async (id, time) => {
        expect(id).toBe(devId);
        expect(time).toBe(MaxRecordableTimeEnum.RECORDABLE_TIME_1500);
      }),
    );

    jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
      jest.fn(async (id) => {
        expect(id).toBe(devId);
      }),
    );

    // Create device and get service via getService (realistic usage pattern)
    const device = new ThetaDevice(devId, devName);
    const service = await device.getService(BleServiceEnum.SHOOTING_CONTROL_COMMAND) as ShootingControlCommand;
    expect(service).toBeDefined();
    expect(service.device.id).toBe(devId);

    // Configure capture settings
    await service.setCaptureMode(CaptureModeEnum.IMAGE);
    await service.setFileFormat(FileFormatEnum.IMAGE_5K);
    await service.setMaxRecordableTime(MaxRecordableTimeEnum.RECORDABLE_TIME_1500);

    // Take picture
    await new Promise<void>((resolve) => {
      service.takePicture((error) => {
        expect(error).toBeUndefined();
        resolve();
      });
    });

    // Verify all native calls were made with correct device ID
    expect(thetaBle.nativeContainService).toHaveBeenCalledWith(devId, BleServiceEnum.SHOOTING_CONTROL_COMMAND);
    expect(thetaBle.nativeSetCaptureMode).toHaveBeenCalledWith(devId, CaptureModeEnum.IMAGE);
    expect(thetaBle.nativeSetFileFormat).toHaveBeenCalledWith(devId, FileFormatEnum.IMAGE_5K);
    expect(thetaBle.nativeSetMaxRecordableTime).toHaveBeenCalledWith(devId, MaxRecordableTimeEnum.RECORDABLE_TIME_1500);
    expect(thetaBle.nativeTakePicture).toHaveBeenCalledWith(devId);
  });

  test('Capture flow with error in configuration step, then successful takePicture', async () => {
    // Mock setFileFormat to fail first
    jest.mocked(thetaBle.nativeSetFileFormat).mockImplementation(
      jest.fn(async () => {
        throw 'file format error';
      }),
    );

    jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
      jest.fn(async (id) => {
        expect(id).toBe(devId);
      }),
    );

    const device = new ThetaDevice(devId, devName);
    const service = await device.getService(BleServiceEnum.SHOOTING_CONTROL_COMMAND) as ShootingControlCommand;
    expect(service).toBeDefined();

    // Try to set file format - should fail
    try {
      await service.setFileFormat(FileFormatEnum.IMAGE_5K);
      throw new Error('Should have thrown');
    } catch (error) {
      expect(error).toBe('file format error');
    }

    // Despite the error, takePicture should still work (no state corruption)
    await new Promise<void>((resolve) => {
      service.takePicture((error) => {
        expect(error).toBeUndefined();
        resolve();
      });
    });

    expect(thetaBle.nativeSetFileFormat).toHaveBeenCalledWith(devId, FileFormatEnum.IMAGE_5K);
    expect(thetaBle.nativeTakePicture).toHaveBeenCalledWith(devId);
  });

  test('Multiple sequential capture operations on same service instance', async () => {
    let captureCount = 0;

    jest.mocked(thetaBle.nativeSetCaptureMode).mockImplementation(
      jest.fn(async (id) => {
        expect(id).toBe(devId);
      }),
    );

    jest.mocked(thetaBle.nativeTakePicture).mockImplementation(
      jest.fn(async (id) => {
        expect(id).toBe(devId);
        captureCount++;
      }),
    );

    const device = new ThetaDevice(devId, devName);
    const service = await device.getService(BleServiceEnum.SHOOTING_CONTROL_COMMAND) as ShootingControlCommand;
    expect(service).toBeDefined();

    // First capture
    await service.setCaptureMode(CaptureModeEnum.IMAGE);
    await new Promise<void>((resolve) => {
      service.takePicture((error) => {
        expect(error).toBeUndefined();
        resolve();
      });
    });

    // Second capture with different mode
    await service.setCaptureMode(CaptureModeEnum.VIDEO);
    await new Promise<void>((resolve) => {
      service.takePicture((error) => {
        expect(error).toBeUndefined();
        resolve();
      });
    });

    // Verify both captures executed
    expect(captureCount).toBe(2);
    expect(thetaBle.nativeSetCaptureMode).toHaveBeenCalledTimes(2);
    expect(thetaBle.nativeTakePicture).toHaveBeenCalledTimes(2);
  });
});
