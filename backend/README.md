# Backend README

## AWS EC2 Instance

### Prerequisites  
 - Account on the AWS Instance (Provided by Dr. Jobe)
 - SSH keypair (Optional)
 - Git Bash (Recommended if on Windows)

 ### Connecting to the EC2 Instance
 1. In the AWS Console Home navigate to All Services > Compute > EC2 > Dashboard
 2. Click on the Instances tab (left side in the Instances section)
 3. Open the instance you want to launch (there is currently only one)
 4. Click Connect > Connect with EC2 Instance Connect

 ### Set up connection from local device (Optional)
 1. Connect to the EC2 Instance via EC2 Instance Connect
 2. `vim ~/.ssh/authorized_keys`
 3. On a new line add your public ssh key
 4. Back in the AWS Console, Navigate to EC2 > Security Groups (left side in the Network & Security Section)
 5. Open the `sg-0d2b52732f0be120e (launch-wizard-1)` security group. 
 6. Edit inbound rules > Add rule:
    - ssh | TCP | 22 | Custom | \<your-public-ip-addr>/32
    - You can get your public ip address by using `curl ifconfig.me` in a bash terminal on your local device
 7. On your local bash terminal `ssh ssh -i "geology-api-key.pem" ubuntu@ec2-3-149-195-187.us-east-2.compute.amazonaws.com`
    - Exact IP is subject to change but can be found in EC2 > Instances > \<instance> > Connect to instance > In SSH client (if you use -i to pass a key, make sure it is the path to your private key)
