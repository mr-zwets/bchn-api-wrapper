/* --- Network Commands --- */
// progress 13/13, plus getexcessiveblock (removed in v29.2.0)

/** Adds or removes a node from the addnode list. */
export interface AddNode {
  method: 'addnode';
  params: [
    node: string,
    command: 'add' | 'remove' | 'onetry'
  ];
  response: null;
}

/** Clears all banned IPs. */
export interface ClearBanned {
  method: 'clearbanned';
  params: [
    manual?: boolean,
    automatic?: boolean
  ];
  response: null;
}

/** Disconnects a node by address or node ID. */
export interface DisconnectNode {
  method: 'disconnectnode';
  params: [
    address?: string,
    nodeid?: number
  ];
  response: null;
}

/** Returns info about manually added nodes. */
export interface GetAddedNodeInfo {
  method: 'getaddednodeinfo';
  params: [
    node?: string
  ];
  response: {
    addednode: string;
    connected: boolean;
    addresses?: {
      address: string;
      connected: string;
    }[];
  }[];
}

/** Returns the number of connections to other nodes. */
export interface GetConnectionCount {
  method: 'getconnectioncount';
  params: [];
  response: number
}

/**
 * Returns the excessive block size setting.
 * @deprecated Removed in BCHN v29.2.0, only works on older nodes.
 */
export interface GetExcessiveBlock {
  method: 'getexcessiveblock';
  params: [];
  response: number;
}

/** Returns network traffic statistics. */
export interface GetNetTotals {
  method: 'getnettotals';
  params: [];
  response: {
    totalbytesrecv: number;
    totalbytessent: number;
    timemillis: number;
    uploadtarget: {
      timeframe: number;
      target: number;
      target_reached: boolean;
      serve_historical_blocks: boolean;
      bytes_left_in_cycle: number;
      time_left_in_cycle: number;
    };
  };
}

/** Returns network configuration and status. */
export interface GetNetworkInfo {
  method: 'getnetworkinfo';
  params: [];
  response: {
    version: number;
    subversion: string;
    protocolversion: number;
    localservices: string;
    /** v29.1.0+ */
    localservicesnames: string[];
    localrelay: boolean;
    timeoffset: number;
    connections: number;
    connections_in: number;
    connections_out: number;
    networkactive: boolean;
    networks: {
      name: string;
      limited: boolean;
      reachable: boolean;
      proxy: string;
      proxy_randomize_credentials: boolean;
    }[];
    relayfee: number;
    excessutxocharge: number;
    localaddresses: {
      address: string;
      port: number;
      score: number;
    }[]
    warnings: string;
  }
}

/** Returns known peer addresses from the address manager. */
export interface GetNodeAddresses {
  method: 'getnodeaddresses';
  params: [
    count?: number
  ];
  response: {
    time: number;
    services: number;
    /** v29.1.0+ */
    servicesnames: string[];
    address: string;
    port: number;
    /** v29.1.0+ */
    network: string;
  }[];
}

/** Returns detailed info about each connected peer. */
export interface GetPeerInfo {
  method: 'getpeerinfo';
  params: [];
  response: {
    id: number;
    addr: string;
    addrbind?: string;
    addrlocal?: string;
    /** Only present when the node uses an asmap. */
    mapped_as?: number;
    services: string;
    /** v29.1.0+ */
    servicesnames: string[];
    relaytxes: boolean;
    lastsend: number;
    lastrecv: number;
    bytessent: number;
    bytesrecv: number;
    conntime: number;
    timeoffset: number;
    pingtime?: number;
    minping?: number;
    /** Only present while waiting for a pong. */
    pingwait?: number;
    version: number;
    subver: string;
    inbound: boolean;
    addnode: boolean;
    /** v29.2.0+ */
    connection_type: 'outbound-full-relay' | 'inbound' | 'manual' | 'addr-fetch' | 'feeler';
    startingheight: number;
    banscore: number;
    synced_headers: number;
    synced_blocks: number;
    inflight: number[];
    addr_processed: number;
    addr_rate_limited: number;
    whitelisted: boolean;
    permissions: string[];
    minfeefilter: number;
    bip152_hb_to: boolean;
    bip152_hb_from: boolean;
    bytessent_per_msg: {
      [msg: string]: number;
    };
    bytesrecv_per_msg: {
      [msg: string]: number;
    };
  }[];
}

/** Returns list of banned IPs/subnets. */
export interface ListBanned {
  method: 'listbanned';
  params: [];
  response: {
    address: string;
    ban_created: number;
    banned_until: number;
    ban_reason: string;
    /** Ban duration in seconds (v29.2.0+). */
    ban_duration: number;
    /** Seconds until the ban expires (v29.2.0+). */
    time_remaining: number;
  }[];
}

/** Pings all connected nodes to measure latency. */
export interface Ping {
  method: 'ping';
  params: [];
  response: null;
}

/** Bans or unbans a node by subnet. */
export interface SetBan {
  method: 'setban';
  params: [
    subnet: string,
    command: 'add' | 'remove',
    bantime?: number,
    absolute?: boolean
  ];
  response: null;
}

/** Enables or disables all P2P network activity. */
export interface SetNetworkActive {
  method: 'setnetworkactive';
  params: [
    state: boolean
  ];
  response: boolean;
}
