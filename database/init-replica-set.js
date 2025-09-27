print('MongoDB Replica Set Initialization Starting...');
sleep(2000);

function initializeReplicaSet() {
  var maxRetries = 10;
  var retryCount = 0;
  
  while (retryCount < maxRetries) {
    try {
      print('Checking replica set status (attempt ' + (retryCount + 1) + '/' + maxRetries + ')...');
      
      var status;
      try {
        status = rs.status();
        if (status.ok === 1) {
          print('✅ Replica set already initialized: ' + status.set);
          print('   Current state: ' + status.members[0].stateStr);
          if (status.members[0].stateStr === 'PRIMARY') {
            print('✅ Replica set is PRIMARY and ready!');
            return true;
          } else {
            print('⏳ Waiting for replica set to become PRIMARY...');
            sleep(5000);
            retryCount++;
            continue;
          }
        }
      } catch (e) {
        if (e.message.includes('no replset config has been received')) {
          print('Replica set not initialized, proceeding with initialization...');
        } else {
          print('⚠️  Error checking status: ' + e.message);
        }
      }
      
      print('Initializing replica set rs0...');
      
      var config = {
        _id: 'rs0',
        members: [
          {
            _id: 0,
            host: 'epayco-database:27017',
            priority: 1
          }
        ]
      };
      
      var result = rs.initiate(config);
      print('   Initialization result: ' + JSON.stringify(result));
      
      if (result.ok === 1) {
        print('✅ Replica set initialization successful!');
        print('⏳ Waiting for replica set to stabilize...');
        
        var waitCount = 0;
        var maxWait = 30;
        
        while (waitCount < maxWait) {
          sleep(2000);
          try {
            var currentStatus = rs.status();
            if (currentStatus.ok === 1 && currentStatus.members[0].stateStr === 'PRIMARY') {
              print('✅ Replica set is now PRIMARY and ready!');
              print('   Final status: ' + currentStatus.members[0].stateStr);
              return true;
            } else {
              print('   Current state: ' + (currentStatus.members ? currentStatus.members[0].stateStr : 'UNKNOWN'));
            }
          } catch (e) {
            print('   Still initializing... (' + e.message + ')');
          }
          waitCount++;
        }
        
        print('⚠️  Replica set initialized but may still be stabilizing');
        return true;
      } else {
        print('❌ Replica set initialization failed: ' + JSON.stringify(result));
        retryCount++;
        if (retryCount < maxRetries) {
          print('   Retrying in 5 seconds...');
          sleep(5000);
        }
      }
      
    } catch (e) {
      print('❌ Error during replica set initialization: ' + e.message);
      retryCount++;
      if (retryCount < maxRetries) {
        print('   Retrying in 5 seconds...');
        sleep(5000);
      }
    }
  }
  
  print('❌ Failed to initialize replica set after ' + maxRetries + ' attempts');
  return false;
}

var success = initializeReplicaSet();

if (success) {
  print('Replica set initialization completed successfully!');
  print('Replica set rs0 is ready for connections');
} else {
  print('Replica set initialization failed!');
  print('   The application may not work correctly');
}

print('Replica set initialization script finished');